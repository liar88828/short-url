<?php

namespace Tests\Unit\Services\Error;

use App\Models\GlobalSetting;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use App\Services\DashboardService;
use App\Services\SandboxService;
use App\Services\SchemaPayloadService;
use App\Services\UrlAccessLogger;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class DashboardAndSandboxServiceErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_service_handles_empty_data_and_all_errors_gracefully(): void
    {
        $service = new DashboardService;

        $emptyStats = $service->getStats();
        $this->assertSame(0, $emptyStats['total_requests']);
        $this->assertSame(100.0, $emptyStats['success_rate']);
        $this->assertSame(0.0, $emptyStats['avg_duration_ms']);

        $emptyDays = $service->getTrafficDays(3, Carbon::parse('2026-12-12 10:00:00'));
        $this->assertCount(3, $emptyDays);
        $this->assertSame(0, $emptyDays[0]['total']);
        $this->assertCount(0, $service->getRecentLogs());
        $this->assertCount(0, $service->getTopItemShorts());

        $fullData = $service->getDashboardData();
        $this->assertArrayHasKey('stats', $fullData);
        $this->assertSame(0, $fullData['stats']['total_master_urls']);
    }

    public function test_sandbox_service_returns_empty_collection_when_no_items_exist(): void
    {
        $service = new SandboxService;
        $items = $service->getItemShortsForSandbox();

        $this->assertCount(0, $items);
    }

    public function test_schema_payload_service_handles_invalid_filters_missing_records_and_delete(): void
    {
        $service = new SchemaPayloadService;

        $paginated = $service->getPaginatedSchemas([
            'method' => 'DELETE',
            'status' => 'unvalidated',
            'item_short_id' => 99999,
            'search' => 'non-existent-endpoint',
        ]);
        $this->assertSame(0, $paginated->total());

        $stats = $service->getStats();
        $this->assertSame(0, $stats['total']);

        $master = MasterUrl::factory()->create();
        $item = ItemShort::factory()->create(['master_url_id' => $master->id]);
        $schema = $service->storeOrUpdate([
            'item_short_id' => $item->id,
            'sub_path' => '/broken-endpoint?foo=bar',
            'http_method' => 'POST',
            'response_schema' => null,
            'is_validated' => false,
        ]);
        $this->assertSame('broken-endpoint', $schema->sub_path);

        $this->assertTrue($service->delete($schema));

        $this->expectException(QueryException::class);
        $service->storeOrUpdate([
            'item_short_id' => 999999,
            'http_method' => 'INVALID',
        ]);
    }

    public function test_url_access_logger_handles_disabled_logging_and_auth_failures(): void
    {
        $logger = new UrlAccessLogger;
        $master = MasterUrl::factory()->create();
        $item = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'err-code']);

        GlobalSetting::current()->update(['is_log_enabled' => false]);

        $req = Request::create('/api/err-code/users', 'GET');
        $logger->logAuthFailure($req, 'invalid_token', 401);
        $logger->logSuccess($req, $item, 'https://target.test/users', 500, (int) (hrtime(true) / 1_000_000), '{"error":"fail"}');

        $this->assertSame(0, UrlAccessLog::query()->count());

        GlobalSetting::current()->update(['is_log_enabled' => true]);
        $logger->logAuthFailure($req, 'expired', 403);
        $this->assertSame(1, UrlAccessLog::query()->where('failure_reason', 'expired')->count());
        $this->assertInstanceOf(SchemaPayload::class, SchemaPayload::query()->make());
    }
}
