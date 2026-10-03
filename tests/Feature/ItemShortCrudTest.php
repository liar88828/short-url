<?php

namespace Tests\Feature;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ItemShortCrudTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsUser(): static
    {
        return $this->actingAs(User::factory()->create());
    }

    // ===== Create =====

    public function test_authenticated_user_can_view_create_form(): void
    {
        $master = MasterUrl::factory()->create();

        $this->actingAsUser()
            ->get("/item-shorts/create?master_url_id={$master->id}")
            ->assertOk();
    }

    // ===== Store =====

    public function test_authenticated_user_can_create_item_short(): void
    {
        $master = MasterUrl::factory()->create();

        $data = [
            'master_url_id' => $master->id,
            'short_name' => 'Gateway Tim Frontend',
            'short_url' => 'frontend-gateway',
            'short_token' => 'client-token-abc12345',
            'allow_method' => ['GET', 'POST'],
            'expired_at' => null,
        ];

        $this->actingAsUser()
            ->post('/item-shorts', $data)
            ->assertRedirect('/master-urls');

        $this->assertDatabaseHas('item_shorts', [
            'master_url_id' => $master->id,
            'short_name' => 'Gateway Tim Frontend',
            'short_url' => 'frontend-gateway',
            'short_token' => 'client-token-abc12345',
        ]);

        $item = ItemShort::where('short_url', 'frontend-gateway')->first();
        $this->assertEquals(['GET', 'POST'], $item->allow_method);
    }

    public function test_store_requires_all_fields(): void
    {
        $this->actingAsUser()
            ->post('/item-shorts', [])
            ->assertSessionHasErrors(['master_url_id', 'short_name', 'short_url', 'short_token']);
    }

    public function test_store_rejects_duplicate_short_url(): void
    {
        $item = ItemShort::factory()->create(['short_url' => 'existing-code']);

        $this->actingAsUser()
            ->post('/item-shorts', [
                'master_url_id' => $item->master_url_id,
                'short_name' => 'New Item',
                'short_url' => 'existing-code',
                'short_token' => 'another-unique-token',
            ])
            ->assertSessionHasErrors('short_url');
    }

    public function test_store_rejects_duplicate_short_token(): void
    {
        $item = ItemShort::factory()->create(['short_token' => 'taken-token']);

        $this->actingAsUser()
            ->post('/item-shorts', [
                'master_url_id' => $item->master_url_id,
                'short_name' => 'New Item',
                'short_url' => 'unique-code-xyz',
                'short_token' => 'taken-token',
            ])
            ->assertSessionHasErrors('short_token');
    }

    // ===== Edit =====

    public function test_authenticated_user_can_view_edit_form(): void
    {
        $item = ItemShort::factory()->create();

        $this->actingAsUser()
            ->get("/item-shorts/{$item->id}/edit")
            ->assertOk();
    }

    // ===== Update =====

    public function test_authenticated_user_can_update_item_short(): void
    {
        $item = ItemShort::factory()->create();

        $this->actingAsUser()
            ->put("/item-shorts/{$item->id}", [
                'master_url_id' => $item->master_url_id,
                'short_name' => 'Updated Short Name',
                'short_url' => 'updated-code',
                'short_token' => 'new-short-token',
                'expired_at' => null,
            ])
            ->assertRedirect('/master-urls');

        $this->assertDatabaseHas('item_shorts', [
            'id' => $item->id,
            'short_name' => 'Updated Short Name',
            'short_url' => 'updated-code',
        ]);
    }

    // ===== Destroy =====

    public function test_authenticated_user_can_delete_item_short(): void
    {
        $item = ItemShort::factory()->create();

        $this->actingAsUser()
            ->delete("/item-shorts/{$item->id}")
            ->assertRedirect('/master-urls');

        $this->assertDatabaseMissing('item_shorts', ['id' => $item->id]);
    }

    // ===== Logs =====

    public function test_guest_cannot_access_logs_page(): void
    {
        $item = ItemShort::factory()->create();

        $this->get("/item-shorts/{$item->id}/logs")
            ->assertRedirect('/login');
    }

    public function test_authenticated_user_can_view_item_short_logs_page(): void
    {
        $item = ItemShort::factory()->create();

        \App\Models\UrlAccessLog::create([
            'item_short_id' => $item->id,
            'short_url' => $item->short_url,
            'sub_path' => 'users/profile',
            'http_method' => 'GET',
            'target_url' => 'https://api.example.com/users/profile',
            'request_path' => "api/{$item->short_url}/users/profile",
            'query_string' => 'limit=10',
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PostmanRuntime/7.36.0',
            'response_status' => 200,
            'response_payload' => '{"id":1,"name":"Test User"}',
            'duration_ms' => 45,
            'accessed_at' => now(),
        ]);

        $this->actingAsUser()
            ->get("/item-shorts/{$item->id}/logs")
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('item-shorts/logs')
                ->has('itemShort')
                ->has('logs.data', 1)
                ->has('stats')
            );
    }

    public function test_logs_page_filters_by_method_and_search(): void
    {
        $item = ItemShort::factory()->create();

        \App\Models\UrlAccessLog::create([
            'item_short_id' => $item->id,
            'short_url' => $item->short_url,
            'sub_path' => 'orders/list',
            'http_method' => 'GET',
            'target_url' => 'https://api.example.com/orders/list',
            'request_path' => "api/{$item->short_url}/orders/list",
            'response_status' => 200,
            'accessed_at' => now(),
        ]);

        \App\Models\UrlAccessLog::create([
            'item_short_id' => $item->id,
            'short_url' => $item->short_url,
            'sub_path' => 'orders/create',
            'http_method' => 'POST',
            'target_url' => 'https://api.example.com/orders/create',
            'request_path' => "api/{$item->short_url}/orders/create",
            'response_status' => 201,
            'accessed_at' => now(),
        ]);

        // Filter GET
        $this->actingAsUser()
            ->get("/item-shorts/{$item->id}/logs?method=GET")
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('item-shorts/logs')
                ->has('logs.data', 1)
                ->where('logs.data.0.http_method', 'GET')
            );

        // Search 'create'
        $this->actingAsUser()
            ->get("/item-shorts/{$item->id}/logs?search=create")
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('item-shorts/logs')
                ->has('logs.data', 1)
                ->where('logs.data.0.sub_path', 'orders/create')
            );
    }

    public function test_authenticated_user_can_delete_access_log(): void
    {
        $item = ItemShort::factory()->create();

        $log = \App\Models\UrlAccessLog::create([
            'item_short_id' => $item->id,
            'short_url' => $item->short_url,
            'sub_path' => 'orders/delete-test',
            'http_method' => 'GET',
            'request_path' => "api/{$item->short_url}/orders/delete-test",
            'response_status' => 200,
            'accessed_at' => now(),
        ]);

        $response = $this->actingAsUser()
            ->delete(route('item-shorts.logs.destroy', [$item, $log]));

        $response->assertRedirect();
        $this->assertDatabaseMissing('url_access_logs', [
            'id' => $log->id,
        ]);
    }

    public function test_delete_access_log_via_json_request(): void
    {
        $item = ItemShort::factory()->create();

        $log = \App\Models\UrlAccessLog::create([
            'item_short_id' => $item->id,
            'short_url' => $item->short_url,
            'sub_path' => 'orders/json-delete-test',
            'http_method' => 'DELETE',
            'request_path' => "api/{$item->short_url}/orders/json-delete-test",
            'response_status' => 200,
            'accessed_at' => now(),
        ]);

        $response = $this->actingAsUser()
            ->deleteJson(route('item-shorts.logs.destroy', [$item, $log]));

        $response->assertOk()
            ->assertJson(['message' => 'Log akses berhasil dihapus.']);

        $this->assertDatabaseMissing('url_access_logs', [
            'id' => $log->id,
        ]);
    }

    public function test_cannot_delete_log_belonging_to_another_item_short(): void
    {
        $item1 = ItemShort::factory()->create(['short_url' => 'short-1']);
        $item2 = ItemShort::factory()->create(['short_url' => 'short-2']);

        $log = \App\Models\UrlAccessLog::create([
            'item_short_id' => $item1->id,
            'short_url' => $item1->short_url,
            'sub_path' => 'orders/unauthorized-delete',
            'http_method' => 'GET',
            'request_path' => "api/{$item1->short_url}/orders/unauthorized-delete",
            'response_status' => 200,
            'accessed_at' => now(),
        ]);

        $this->actingAsUser()
            ->delete(route('item-shorts.logs.destroy', [$item2, $log]))
            ->assertNotFound();

        $this->assertDatabaseHas('url_access_logs', [
            'id' => $log->id,
        ]);
    }
}
