<?php

namespace Tests\Feature;

use App\Http\Controllers\SchemaPayloadController;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Inertia\Response;
use Tests\TestCase;

class SchemaPayloadTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private MasterUrl $masterUrl;

    private ItemShort $itemShort;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();

        $this->masterUrl = MasterUrl::create([
            'original_name' => 'Test API',
            'original_url' => 'https://api.example.com/v1',
            'original_token' => 'secret_original_token_123',
        ]);

        $this->itemShort = ItemShort::create([
            'master_url_id' => $this->masterUrl->id,
            'short_name' => 'My Test Service',
            'short_url' => 'my-test-svc',
            'short_token' => 'client_token_abc',
            'allow_method' => ['GET', 'POST'],
        ]);
    }

    public function test_authenticated_user_can_store_and_validate_schema_payload(): void
    {
        $response = $this->actingAs($this->user)
            ->post(route('schema-payloads.store'), [
                'item_short_id' => $this->itemShort->id,
                'sub_path' => 'users/list',
                'http_method' => 'GET',
                'response_schema' => [
                    'type' => 'object',
                    'properties' => [
                        'status' => ['type' => 'string'],
                        'data' => ['type' => 'array'],
                    ],
                ],
                'is_validated' => true,
                'label' => 'List Users Schema',
                'notes' => 'Schema for listing users',
            ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('schema_payloads', [
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'users/list',
            'http_method' => 'GET',
            'validated_by' => $this->user->id,
            'label' => 'List Users Schema',
        ]);

        $schema = SchemaPayload::where('item_short_id', $this->itemShort->id)->first();
        $this->assertNotNull($schema);
        $this->assertNotNull($schema->validated_at);
    }

    public function test_storing_schema_links_matching_past_access_logs(): void
    {
        $log = UrlAccessLog::create([
            'short_url' => $this->itemShort->short_url,
            'request_path' => 'my-test-svc/master-data',
            'target_url' => 'https://api.example.com/v1/master-data',
            'response_status' => 200,
            'accessed_at' => now(),
        ]);

        $this->assertNull($log->schema_payload_id);

        $this->actingAs($this->user)
            ->post(route('schema-payloads.store'), [
                'item_short_id' => $this->itemShort->id,
                'sub_path' => 'master-data',
                'http_method' => 'GET',
                'response_schema' => ['type' => 'object'],
                'is_validated' => true,
            ]);

        $log->refresh();
        $this->assertNotNull($log->schema_payload_id);
    }

    public function test_authenticated_user_can_destroy_schema_payload(): void
    {
        $schema = SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'delete-me',
            'http_method' => 'POST',
        ]);

        $response = $this->actingAs($this->user)
            ->delete(route('schema-payloads.destroy', $schema));

        $response->assertRedirect();
        $this->assertDatabaseMissing('schema_payloads', [
            'id' => $schema->id,
        ]);
    }

    public function test_guest_cannot_access_schemas_index(): void
    {
        $response = $this->get(route('schema-payloads.index'));

        $response->assertRedirect(route('login'));
    }

    public function test_authenticated_user_can_view_schemas_index_and_filter(): void
    {
        SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'api/products',
            'http_method' => 'GET',
            'label' => 'Products List',
        ]);

        $response = $this->actingAs($this->user)
            ->get(route('schema-payloads.index', [
                'search' => 'products',
                'method' => 'GET',
            ]));

        $response->assertOk();

        $controller = app(SchemaPayloadController::class);
        $request = Request::create('/schemas', 'GET', [
            'search' => 'products',
            'method' => 'GET',
        ]);
        $directResponse = $controller->index($request);
        $this->assertInstanceOf(Response::class, $directResponse);
    }

    public function test_existing_endpoint_schema_is_not_replaced_or_updated_without_explicit_id(): void
    {
        $existing = SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'protected-endpoint',
            'http_method' => 'GET',
            'response_schema' => ['type' => 'object', 'properties' => ['initial' => ['type' => 'string']]],
            'label' => 'Original Label',
        ]);

        // Attempting to store another schema for same endpoint without passing 'id'
        $response = $this->actingAs($this->user)
            ->post(route('schema-payloads.store'), [
                'item_short_id' => $this->itemShort->id,
                'sub_path' => 'protected-endpoint',
                'http_method' => 'GET',
                'response_schema' => ['type' => 'object', 'properties' => ['new_data' => ['type' => 'string']]],
                'label' => 'Overwritten Label Attempt',
            ]);

        $response->assertRedirect();

        $existing->refresh();
        $this->assertSame(['type' => 'object', 'properties' => ['initial' => ['type' => 'string']]], $existing->response_schema);
        $this->assertSame('Original Label', $existing->label);
    }

    public function test_existing_endpoint_schema_can_be_updated_when_explicit_id_is_provided(): void
    {
        $existing = SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'editable-endpoint',
            'http_method' => 'GET',
            'response_schema' => ['type' => 'object', 'properties' => ['initial' => ['type' => 'string']]],
            'label' => 'Old Label',
        ]);

        $response = $this->actingAs($this->user)
            ->post(route('schema-payloads.store'), [
                'id' => $existing->id,
                'item_short_id' => $this->itemShort->id,
                'sub_path' => 'editable-endpoint',
                'http_method' => 'GET',
                'response_schema' => ['type' => 'object', 'properties' => ['updated' => ['type' => 'string']]],
                'label' => 'Updated Label',
            ]);

        $response->assertRedirect();

        $existing->refresh();
        $this->assertSame(['type' => 'object', 'properties' => ['updated' => ['type' => 'string']]], $existing->response_schema);
        $this->assertSame('Updated Label', $existing->label);
    }
}
