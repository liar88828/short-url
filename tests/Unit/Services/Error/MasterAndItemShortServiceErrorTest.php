<?php

namespace Tests\Unit\Services\Error;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\UrlAccessLog;
use App\Services\ItemShortService;
use App\Services\MasterUrlService;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Tests\TestCase;

class MasterAndItemShortServiceErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_master_url_service_handles_empty_lists_invalid_updates_and_delete(): void
    {
        $service = new MasterUrlService;

        $this->assertCount(0, $service->getMasterUrlsList());
        $this->assertSame(0, $service->getPaginatedMasterUrls()->total());

        $master = MasterUrl::factory()->create(['original_token' => 'tok-orig']);
        $prepared = $service->prepareForEdit($master);
        $this->assertContains('original_token', array_keys($prepared->toArray()));

        $updated = $service->update($master, ['original_name' => 'Fallback Name']);
        $this->assertSame('Fallback Name', $updated->original_name);

        $this->assertTrue($service->delete($master));
        $this->assertSame(0, MasterUrl::query()->count());

        $this->expectException(QueryException::class);
        $service->update(MasterUrl::factory()->create(), ['original_url' => null]);
    }

    public function test_item_short_service_handles_failed_logs_mismatched_delete_log_and_endpoints_reset(): void
    {
        $service = new ItemShortService;

        $this->assertCount(0, $service->getItemShortsList());

        $master = MasterUrl::factory()->create();
        $itemA = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'item-a']);
        $itemB = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'item-b']);

        UrlAccessLog::factory()->create([
            'short_url' => 'item-a',
            'response_status' => 500,
            'failure_reason' => 'http_error_500',
            'accessed_at' => now(),
        ]);

        $otherLog = UrlAccessLog::factory()->create([
            'short_url' => 'item-b',
            'response_status' => 404,
            'accessed_at' => now(),
        ]);

        $failedLogs = $service->getPaginatedLogs($itemA, ['status' => 'failed', 'search' => 'http_error_500']);
        $this->assertSame(1, $failedLogs->total());

        $stats = $service->getLogStats($itemA);
        $this->assertSame(1, $stats['failed']);

        $this->assertCount(0, $service->getSchemas($itemA));

        $service->updateAllowedEndpoints($itemA, null);
        $this->assertNull($itemA->fresh()->allow_endpoints);

        $service->update($itemA, ['short_name' => 'Renamed']);
        $this->assertSame('Renamed', $itemA->fresh()->short_name);

        // Attempting to delete a log belonging to itemB via itemA must abort(404)
        try {
            $service->deleteLog($itemA, $otherLog);
            $this->fail('Expected NotFoundHttpException when deleting mismatched log.');
        } catch (NotFoundHttpException) {
            $this->assertNotNull(UrlAccessLog::query()->find($otherLog->id));
        }

        $this->assertTrue($service->delete($itemA));
        $this->assertTrue($service->delete($itemB));
    }
}
