<?php

namespace Tests\Unit;

use App\Data\Validate\StoreItemShortData;
use App\Data\Validate\UpdateItemShortData;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use App\Models\User;
use App\Services\ItemShortService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Tests\TestCase;

class ItemShortServiceTest extends TestCase
{
    use RefreshDatabase;

    private ItemShortService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new ItemShortService;
    }

    public function test_get_item_shorts_list_returns_ordered_item_shorts(): void
    {
        $master = MasterUrl::factory()->create();
        $i3 = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_name' => 'Zebra Endpoint']);
        $i1 = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_name' => 'Alpha Endpoint']);
        $i2 = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_name' => 'Beta Endpoint']);

        $list = $this->service->getItemShortsList();

        $this->assertCount(3, $list);
        $this->assertSame(['Alpha Endpoint', 'Beta Endpoint', 'Zebra Endpoint'], $list->pluck('short_name')->all());
        $this->assertTrue($list->first()->relationLoaded('masterUrl'));
    }

    public function test_create_with_store_item_short_data(): void
    {
        $masterUrl = MasterUrl::factory()->create();

        $data = new StoreItemShortData(
            master_url_id: $masterUrl->id,
            short_name: 'Short API',
            short_url: 'short-api',
            short_token: 'token_abc123',
            allow_method: ['GET', 'POST'],
            allow_endpoints: ['/users', '/orders'],
            expired_at: null
        );

        $itemShort = $this->service->create($data);

        $this->assertInstanceOf(ItemShort::class, $itemShort);
        $this->assertDatabaseHas('item_shorts', [
            'id' => $itemShort->id,
            'master_url_id' => $masterUrl->id,
            'short_name' => 'Short API',
            'short_url' => 'short-api',
            'short_token' => 'token_abc123',
        ]);
    }

    public function test_create_with_array(): void
    {
        $masterUrl = MasterUrl::factory()->create();

        $data = [
            'master_url_id' => $masterUrl->id,
            'short_name' => 'Short Direct',
            'short_url' => 'short-direct',
            'short_token' => 'token_direct123',
            'allow_method' => ['GET'],
        ];

        $itemShort = $this->service->create($data);

        $this->assertInstanceOf(ItemShort::class, $itemShort);
        $this->assertDatabaseHas('item_shorts', [
            'id' => $itemShort->id,
            'short_name' => 'Short Direct',
            'short_url' => 'short-direct',
        ]);
    }

    public function test_update_with_update_item_short_data(): void
    {
        $masterUrl = MasterUrl::factory()->create();
        $itemShort = ItemShort::factory()->for($masterUrl)->create([
            'short_name' => 'Old Name',
            'short_url' => 'old-url',
            'short_token' => 'old_token',
        ]);

        $data = new UpdateItemShortData(
            master_url_id: $masterUrl->id,
            short_name: 'Updated Name',
            short_url: 'updated-url',
            short_token: 'updated_token',
            allow_method: ['PUT', 'DELETE'],
            allow_endpoints: ['/api/v2'],
            expired_at: null
        );

        $updated = $this->service->update($itemShort, $data);

        $this->assertSame($itemShort->id, $updated->id);
        $this->assertDatabaseHas('item_shorts', [
            'id' => $itemShort->id,
            'short_name' => 'Updated Name',
            'short_url' => 'updated-url',
            'short_token' => 'updated_token',
        ]);
    }

    public function test_update_with_array(): void
    {
        $itemShort = ItemShort::factory()->create([
            'short_name' => 'Initial Name',
        ]);

        $updated = $this->service->update($itemShort, [
            'short_name' => 'New Name Via Array',
        ]);

        $this->assertSame('New Name Via Array', $updated->short_name);
        $this->assertDatabaseHas('item_shorts', [
            'id' => $itemShort->id,
            'short_name' => 'New Name Via Array',
        ]);
    }

    public function test_update_allowed_endpoints(): void
    {
        $itemShort = ItemShort::factory()->create([
            'allow_endpoints' => null,
        ]);

        $updated = $this->service->updateAllowedEndpoints($itemShort, ['/api/v1/users', '/api/v1/posts']);

        $this->assertSame(['/api/v1/users', '/api/v1/posts'], $updated->allow_endpoints);
        $this->assertDatabaseHas('item_shorts', [
            'id' => $itemShort->id,
            'allow_endpoints' => json_encode(['/api/v1/users', '/api/v1/posts']),
        ]);

        $cleared = $this->service->updateAllowedEndpoints($itemShort, null);
        $this->assertNull($cleared->allow_endpoints);
    }

    public function test_delete_removes_item_short(): void
    {
        $itemShort = ItemShort::factory()->create();

        $result = $this->service->delete($itemShort);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('item_shorts', [
            'id' => $itemShort->id,
        ]);
    }

    public function test_get_paginated_logs_returns_logs_ordered_by_accessed_at_desc(): void
    {
        $itemShort = ItemShort::factory()->create(['short_url' => 'test-short']);

        $log1 = UrlAccessLog::factory()->create([
            'short_url' => 'test-short',
            'accessed_at' => now()->subMinutes(10),
        ]);
        $log2 = UrlAccessLog::factory()->create([
            'short_url' => 'test-short',
            'accessed_at' => now(),
        ]);
        // Different short url should not appear
        UrlAccessLog::factory()->create([
            'short_url' => 'other-short',
        ]);

        $result = $this->service->getPaginatedLogs($itemShort, [], 10);

        $this->assertCount(2, $result->items());
        $this->assertSame(2, $result->total());
        $this->assertSame($log2->id, $result->items()[0]->id);
        $this->assertSame($log1->id, $result->items()[1]->id);
    }

    public function test_get_paginated_logs_filters_by_method(): void
    {
        $itemShort = ItemShort::factory()->create(['short_url' => 'method-short']);

        $schemaGet = SchemaPayload::factory()->for($itemShort)->create(['http_method' => 'GET']);
        $schemaPost = SchemaPayload::factory()->for($itemShort)->create(['http_method' => 'POST']);

        $getLog = UrlAccessLog::factory()->create([
            'short_url' => 'method-short',
            'schema_payload_id' => $schemaGet->id,
        ]);
        $postLog = UrlAccessLog::factory()->create([
            'short_url' => 'method-short',
            'schema_payload_id' => $schemaPost->id,
        ]);

        $resultGet = $this->service->getPaginatedLogs($itemShort, ['method' => 'GET']);
        $this->assertCount(1, $resultGet->items());
        $this->assertSame($getLog->id, $resultGet->items()[0]->id);

        $resultPost = $this->service->getPaginatedLogs($itemShort, ['method' => 'post']);
        $this->assertCount(1, $resultPost->items());
        $this->assertSame($postLog->id, $resultPost->items()[0]->id);
    }

    public function test_get_paginated_logs_filters_by_status(): void
    {
        $itemShort = ItemShort::factory()->create(['short_url' => 'status-short']);

        $successLog1 = UrlAccessLog::factory()->create(['short_url' => 'status-short', 'response_status' => 200]);
        $successLog2 = UrlAccessLog::factory()->create(['short_url' => 'status-short', 'response_status' => 302]);
        $failedLog1 = UrlAccessLog::factory()->create(['short_url' => 'status-short', 'response_status' => 404]);
        $failedLog2 = UrlAccessLog::factory()->create(['short_url' => 'status-short', 'response_status' => 500]);
        $failedLog3 = UrlAccessLog::factory()->create(['short_url' => 'status-short', 'response_status' => null]);

        $successResult = $this->service->getPaginatedLogs($itemShort, ['status' => 'success']);
        $this->assertCount(2, $successResult->items());
        $this->assertTrue(collect($successResult->items())->pluck('id')->contains($successLog1->id));
        $this->assertTrue(collect($successResult->items())->pluck('id')->contains($successLog2->id));

        $failedResult = $this->service->getPaginatedLogs($itemShort, ['status' => 'failed']);
        $this->assertCount(3, $failedResult->items());
        $this->assertTrue(collect($failedResult->items())->pluck('id')->contains($failedLog1->id));
        $this->assertTrue(collect($failedResult->items())->pluck('id')->contains($failedLog2->id));
        $this->assertTrue(collect($failedResult->items())->pluck('id')->contains($failedLog3->id));
    }

    public function test_get_paginated_logs_filters_by_search_query(): void
    {
        $itemShort = ItemShort::factory()->create(['short_url' => 'search-short']);
        $schema = SchemaPayload::factory()->for($itemShort)->create(['sub_path' => 'payments/checkout']);

        $logPath = UrlAccessLog::factory()->create([
            'short_url' => 'search-short',
            'request_path' => '/api/v1/unique-path',
        ]);
        $logIp = UrlAccessLog::factory()->create([
            'short_url' => 'search-short',
            'ip_address' => '192.168.99.100',
        ]);
        $logReason = UrlAccessLog::factory()->create([
            'short_url' => 'search-short',
            'failure_reason' => 'Connection timeout to backend',
        ]);
        $logSchema = UrlAccessLog::factory()->create([
            'short_url' => 'search-short',
            'schema_payload_id' => $schema->id,
            'request_path' => '/api/other',
        ]);

        $resultPath = $this->service->getPaginatedLogs($itemShort, ['search' => 'unique-path']);
        $this->assertCount(1, $resultPath->items());
        $this->assertSame($logPath->id, $resultPath->items()[0]->id);

        $resultIp = $this->service->getPaginatedLogs($itemShort, ['search' => '192.168.99']);
        $this->assertCount(1, $resultIp->items());
        $this->assertSame($logIp->id, $resultIp->items()[0]->id);

        $resultReason = $this->service->getPaginatedLogs($itemShort, ['search' => 'timeout to backend']);
        $this->assertCount(1, $resultReason->items());
        $this->assertSame($logReason->id, $resultReason->items()[0]->id);

        $resultSchema = $this->service->getPaginatedLogs($itemShort, ['search' => 'payments/checkout']);
        $this->assertCount(1, $resultSchema->items());
        $this->assertSame($logSchema->id, $resultSchema->items()[0]->id);
    }

    public function test_get_log_stats_calculates_correct_aggregates(): void
    {
        $itemShort = ItemShort::factory()->create(['short_url' => 'stats-short']);

        UrlAccessLog::factory()->create([
            'short_url' => 'stats-short',
            'response_status' => 200,
            'duration_ms' => 100,
        ]);
        UrlAccessLog::factory()->create([
            'short_url' => 'stats-short',
            'response_status' => 201,
            'duration_ms' => 200,
        ]);
        UrlAccessLog::factory()->create([
            'short_url' => 'stats-short',
            'response_status' => 404,
            'duration_ms' => 300,
        ]);
        UrlAccessLog::factory()->create([
            'short_url' => 'stats-short',
            'response_status' => null,
            'duration_ms' => null,
        ]);

        $stats = $this->service->getLogStats($itemShort);

        $this->assertSame(4, $stats['total']);
        $this->assertSame(2, $stats['success']);
        $this->assertSame(2, $stats['failed']);
        $this->assertSame(200, $stats['avg_duration_ms']); // (100 + 200 + 300) / 3 = 200
    }

    public function test_get_schemas_returns_item_short_schemas_with_validator_and_access_logs_count(): void
    {
        $user = User::factory()->create();
        $itemShort = ItemShort::factory()->create();

        $schema1 = SchemaPayload::factory()->for($itemShort)->create([
            'validated_by' => $user->id,
            'updated_at' => now()->subMinutes(5),
        ]);
        $schema2 = SchemaPayload::factory()->for($itemShort)->create([
            'validated_by' => null,
            'updated_at' => now(),
        ]);

        UrlAccessLog::factory()->count(3)->create([
            'schema_payload_id' => $schema1->id,
            'short_url' => $itemShort->short_url,
        ]);

        $schemas = $this->service->getSchemas($itemShort);

        $this->assertCount(2, $schemas);
        $this->assertSame($schema2->id, $schemas[0]->id); // latest updated_at
        $this->assertSame($schema1->id, $schemas[1]->id);

        $this->assertSame(3, $schemas[1]->access_logs_count);
        $this->assertSame(0, $schemas[0]->access_logs_count);
        $this->assertNotNull($schemas[1]->validator);
        $this->assertSame($user->id, $schemas[1]->validator->id);
    }

    public function test_delete_log_successfully_deletes_when_matching_short_url(): void
    {
        $itemShort = ItemShort::factory()->create(['short_url' => 'del-short']);
        $log = UrlAccessLog::factory()->create(['short_url' => 'del-short']);

        $result = $this->service->deleteLog($itemShort, $log);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('url_access_logs', ['id' => $log->id]);
    }

    public function test_delete_log_successfully_deletes_when_matching_schema_payload_item_short(): void
    {
        $itemShort = ItemShort::factory()->create(['short_url' => 'del-short-1']);
        $schema = SchemaPayload::factory()->for($itemShort)->create();
        $log = UrlAccessLog::factory()->create([
            'short_url' => 'del-short-different',
            'schema_payload_id' => $schema->id,
        ]);

        $result = $this->service->deleteLog($itemShort, $log);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('url_access_logs', ['id' => $log->id]);
    }

    public function test_delete_log_throws_404_when_log_does_not_belong_to_item_short(): void
    {
        $itemShort1 = ItemShort::factory()->create(['short_url' => 'item-1']);
        $itemShort2 = ItemShort::factory()->create(['short_url' => 'item-2']);
        $log2 = UrlAccessLog::factory()->create(['short_url' => 'item-2', 'schema_payload_id' => null]);

        $this->expectException(NotFoundHttpException::class);

        $this->service->deleteLog($itemShort1, $log2);
    }
}
