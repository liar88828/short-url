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
                'mock_response' => [
                    'status' => 'success',
                    'data' => [
                        ['id' => 1, 'name' => 'John Doe'],
                    ],
                ],
                'mock_status_code' => 200,
                'is_mock_enabled' => true,
                'is_validated' => true,
                'label' => 'List Users Schema',
                'notes' => 'Mock data for listing users',
            ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('schema_payloads', [
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'users/list',
            'http_method' => 'GET',
            'mock_status_code' => 200,
            'is_mock_enabled' => true,
            'validated_by' => $this->user->id,
            'label' => 'List Users Schema',
        ]);

        $schema = SchemaPayload::where('item_short_id', $this->itemShort->id)->first();
        $this->assertNotNull($schema);
        $this->assertNotNull($schema->validated_at);
        $this->assertTrue($schema->isMockReady());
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
                'mock_response' => ['result' => 'ok'],
                'is_mock_enabled' => true,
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
            'mock_status_code' => 200,
            'is_mock_enabled' => false,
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
            'mock_status_code' => 200,
            'is_mock_enabled' => true,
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

    public function test_authenticated_user_can_toggle_mock_mode_between_real_and_fake(): void
    {
        $schema = SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'switch-test',
            'http_method' => 'GET',
            'mock_status_code' => 200,
            'is_mock_enabled' => false,
        ]);

        // Toggle to fake/mock
        $response = $this->actingAs($this->user)
            ->patch(route('schema-payloads.toggle-mock', $schema), [
                'is_mock_enabled' => true,
            ]);

        $response->assertRedirect();
        $this->assertTrue($schema->fresh()->is_mock_enabled);

        // Toggle back to real
        $response = $this->actingAs($this->user)
            ->patch(route('schema-payloads.toggle-mock', $schema), [
                'is_mock_enabled' => false,
            ]);

        $response->assertRedirect();
        $this->assertFalse($schema->fresh()->is_mock_enabled);
    }

    public function test_existing_endpoint_schema_is_not_replaced_or_updated_without_explicit_id(): void
    {
        $existing = SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'protected-endpoint',
            'http_method' => 'GET',
            'mock_response' => ['initial' => 'original_mock_data'],
            'mock_status_code' => 200,
            'is_mock_enabled' => true,
            'label' => 'Original Label',
        ]);

        // Attempting to store another schema for same endpoint without passing 'id'
        $response = $this->actingAs($this->user)
            ->post(route('schema-payloads.store'), [
                'item_short_id' => $this->itemShort->id,
                'sub_path' => 'protected-endpoint',
                'http_method' => 'GET',
                'mock_response' => ['new_data' => 'should_not_overwrite'],
                'mock_status_code' => 201,
                'label' => 'Overwritten Label Attempt',
            ]);

        $response->assertRedirect();

        $existing->refresh();
        $this->assertSame(['initial' => 'original_mock_data'], $existing->mock_response);
        $this->assertSame('Original Label', $existing->label);
        $this->assertSame(200, $existing->mock_status_code);
    }

    public function test_existing_endpoint_schema_can_be_updated_when_explicit_id_is_provided(): void
    {
        $existing = SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'editable-endpoint',
            'http_method' => 'GET',
            'mock_response' => ['initial' => 'original'],
            'label' => 'Old Label',
        ]);

        $response = $this->actingAs($this->user)
            ->post(route('schema-payloads.store'), [
                'id' => $existing->id,
                'item_short_id' => $this->itemShort->id,
                'sub_path' => 'editable-endpoint',
                'http_method' => 'GET',
                'mock_response' => ['updated' => 'new_value'],
                'label' => 'Updated Label',
            ]);

        $response->assertRedirect();

        $existing->refresh();
        $this->assertSame(['updated' => 'new_value'], $existing->mock_response);
        $this->assertSame('Updated Label', $existing->label);
    }
}
