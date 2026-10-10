<?php

namespace Tests\Unit;

use App\Data\Validate\SchemaPayloadData;
use App\Data\Validate\ToggleMockData;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use App\Models\User;
use App\Services\FakerDefinitionService;
use App\Services\SchemaPayloadService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SchemaPayloadServiceTest extends TestCase
{
    use RefreshDatabase;

    private SchemaPayloadService $service;

    private ItemShort $itemShort;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $fakerService = new FakerDefinitionService;
        $this->service = new SchemaPayloadService($fakerService);

        $this->user = User::factory()->create();

        $master = MasterUrl::create([
            'original_name' => 'API Service',
            'original_url' => 'https://api.example.com',
            'original_token' => 'orig_token_123',
        ]);

        $this->itemShort = ItemShort::create([
            'master_url_id' => $master->id,
            'short_name' => 'Service Gateway',
            'short_url' => 'service-gw',
            'short_token' => 'gw_token_abc',
            'allow_method' => ['GET', 'POST'],
        ]);
    }

    // ==========================================
    // getPaginatedSchemas()
    // ==========================================

    public function test_get_paginated_schemas_returns_all_by_default(): void
    {
        SchemaPayload::factory()->count(3)->create([
            'item_short_id' => $this->itemShort->id,
        ]);

        $result = $this->service->getPaginatedSchemas([], 10);

        $this->assertCount(3, $result->items());
    }

    public function test_get_paginated_schemas_filters_by_method(): void
    {
        SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'http_method' => 'GET',
        ]);
        SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'http_method' => 'POST',
        ]);

        $result = $this->service->getPaginatedSchemas(['method' => 'GET']);

        $this->assertCount(1, $result->items());
        $this->assertSame('GET', $result->items()[0]->http_method);
    }

    public function test_get_paginated_schemas_filters_by_item_short_id(): void
    {
        $otherMaster = MasterUrl::create([
            'original_name' => 'Other API',
            'original_url' => 'https://other.example.com',
            'original_token' => 'other_token',
        ]);
        $otherItem = ItemShort::create([
            'master_url_id' => $otherMaster->id,
            'short_name' => 'Other Svc',
            'short_url' => 'other-svc',
            'short_token' => 'other_tok',
        ]);

        SchemaPayload::factory()->create(['item_short_id' => $this->itemShort->id]);
        SchemaPayload::factory()->create(['item_short_id' => $otherItem->id]);

        $result = $this->service->getPaginatedSchemas(['item_short_id' => $this->itemShort->id]);

        $this->assertCount(1, $result->items());
        $this->assertSame($this->itemShort->id, $result->items()[0]->item_short_id);
    }

    public function test_get_paginated_schemas_filters_by_mock_status(): void
    {
        SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'is_mock_enabled' => true,
            'validated_at' => now(),
        ]);
        SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'is_mock_enabled' => false,
            'validated_at' => null,
        ]);

        $mockEnabled = $this->service->getPaginatedSchemas(['mock_status' => 'mock_enabled']);
        $this->assertCount(1, $mockEnabled->items());
        $this->assertTrue($mockEnabled->items()[0]->is_mock_enabled);

        $mockDisabled = $this->service->getPaginatedSchemas(['mock_status' => 'mock_disabled']);
        $this->assertCount(1, $mockDisabled->items());
        $this->assertFalse($mockDisabled->items()[0]->is_mock_enabled);

        $validated = $this->service->getPaginatedSchemas(['mock_status' => 'validated']);
        $this->assertCount(1, $validated->items());
        $this->assertNotNull($validated->items()[0]->validated_at);

        $unvalidated = $this->service->getPaginatedSchemas(['mock_status' => 'unvalidated']);
        $this->assertCount(1, $unvalidated->items());
        $this->assertNull($unvalidated->items()[0]->validated_at);
    }

    public function test_get_paginated_schemas_filters_by_search_query(): void
    {
        SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'customers/invoices',
            'label' => 'Customer Invoices API',
            'notes' => 'Important invoices endpoint',
        ]);
        SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'products/list',
            'label' => 'Products List',
            'notes' => 'Product catalog',
        ]);

        $searchSubPath = $this->service->getPaginatedSchemas(['search' => 'invoices']);
        $this->assertCount(1, $searchSubPath->items());

        $searchLabel = $this->service->getPaginatedSchemas(['search' => 'Customer']);
        $this->assertCount(1, $searchLabel->items());

        $searchItemShort = $this->service->getPaginatedSchemas(['search' => 'Service Gateway']);
        $this->assertCount(2, $searchItemShort->items());
    }

    // ==========================================
    // getStats()
    // ==========================================

    public function test_get_stats_aggregates_counts_correctly(): void
    {
        $schema1 = SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'is_mock_enabled' => true,
            'validated_at' => now(),
        ]);
        $schema2 = SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'is_mock_enabled' => false,
            'validated_at' => null,
        ]);

        UrlAccessLog::create([
            'short_url' => $this->itemShort->short_url,
            'request_path' => 'service-gw/customers',
            'schema_payload_id' => $schema1->id,
            'accessed_at' => now(),
        ]);
        UrlAccessLog::create([
            'short_url' => $this->itemShort->short_url,
            'request_path' => 'service-gw/unknown',
            'schema_payload_id' => null,
            'accessed_at' => now(),
        ]);

        $stats = $this->service->getStats();

        $this->assertSame(2, $stats['total']);
        $this->assertSame(1, $stats['mock_enabled']);
        $this->assertSame(1, $stats['validated']);
        $this->assertSame(1, $stats['total_hits']);
    }

    // ==========================================
    // storeOrUpdate()
    // ==========================================

    public function test_store_or_update_creates_new_schema_payload(): void
    {
        $data = new SchemaPayloadData(
            item_short_id: $this->itemShort->id,
            sub_path: 'api/v1/orders',
            http_method: 'POST',
            response_schema: ['type' => 'object'],
            mock_response: ['status' => 'created'],
            mock_status_code: 201,
            is_mock_enabled: true,
            is_validated: true,
            label: 'Create Order Endpoint',
            notes: 'Notes about order creation',
        );

        $schema = $this->service->storeOrUpdate($data, $this->user->id);

        $this->assertInstanceOf(SchemaPayload::class, $schema);
        $this->assertSame('api/v1/orders', $schema->sub_path);
        $this->assertSame('POST', $schema->http_method);
        $this->assertSame(201, $schema->mock_status_code);
        $this->assertTrue($schema->is_mock_enabled);
        $this->assertSame($this->user->id, $schema->validated_by);
        $this->assertNotNull($schema->validated_at);
        $this->assertDatabaseHas('schema_payloads', [
            'id' => $schema->id,
            'sub_path' => 'api/v1/orders',
            'http_method' => 'POST',
        ]);
    }

    public function test_store_or_update_updates_existing_when_id_matches(): void
    {
        $existing = SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'orders/details',
            'http_method' => 'GET',
            'label' => 'Old Label',
            'mock_status_code' => 200,
        ]);

        $data = new SchemaPayloadData(
            id: $existing->id,
            item_short_id: $this->itemShort->id,
            sub_path: 'orders/details',
            http_method: 'GET',
            mock_response: ['updated' => true],
            mock_status_code: 202,
            label: 'New Updated Label',
        );

        $updated = $this->service->storeOrUpdate($data, $this->user->id);

        $this->assertSame($existing->id, $updated->id);
        $this->assertSame('New Updated Label', $updated->label);
        $this->assertSame(202, $updated->mock_status_code);
    }

    public function test_store_or_update_links_unlinked_past_access_logs(): void
    {
        $log = UrlAccessLog::create([
            'short_url' => $this->itemShort->short_url,
            'request_path' => 'api/service-gw/orders/history',
            'target_url' => 'https://api.example.com/orders/history',
            'response_status' => 200,
            'accessed_at' => now(),
        ]);

        $this->assertNull($log->schema_payload_id);

        $data = new SchemaPayloadData(
            item_short_id: $this->itemShort->id,
            sub_path: 'orders/history',
            http_method: 'GET',
            mock_response: ['history' => []],
        );

        $schema = $this->service->storeOrUpdate($data);

        $log->refresh();
        $this->assertSame($schema->id, $log->schema_payload_id);
    }

    // ==========================================
    // toggleMock()
    // ==========================================

    public function test_toggle_mock_enables_and_validates_schema(): void
    {
        $schema = SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'is_mock_enabled' => false,
            'validated_at' => null,
            'validated_by' => null,
        ]);

        $toggled = $this->service->toggleMock($schema, true, ['data' => 'mocked'], $this->user->id);

        $this->assertTrue($toggled->is_mock_enabled);
        $this->assertSame($this->user->id, $toggled->validated_by);
        $this->assertNotNull($toggled->validated_at);
        $this->assertSame(['data' => 'mocked'], $toggled->mock_response);
    }

    public function test_toggle_mock_with_toggle_mock_data_dto(): void
    {
        $schema = SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
            'is_mock_enabled' => false,
            'use_faker' => false,
            'is_cache' => false,
        ]);

        $dto = new ToggleMockData(
            is_mock_enabled: true,
            use_faker: true,
            is_cache: true,
            mock_response: ['mode' => 'faker'],
        );

        $toggled = $this->service->toggleMock($schema, $dto, null, $this->user->id);

        $this->assertTrue($toggled->is_mock_enabled);
        $this->assertTrue($toggled->use_faker);
        $this->assertTrue($toggled->is_cache);
        $this->assertSame(['mode' => 'faker'], $toggled->mock_response);
    }

    public function test_delete_removes_schema_payload(): void
    {
        $schema = SchemaPayload::factory()->create([
            'item_short_id' => $this->itemShort->id,
        ]);

        $result = $this->service->delete($schema);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('schema_payloads', ['id' => $schema->id]);
    }
}
