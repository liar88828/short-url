<?php

namespace Tests\Feature;

use App\Data\Validate\StoreItemShortData;
use App\Data\Validate\UpdateItemShortData;
use App\Http\Controllers\ItemShortController;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;
use Tests\TestCase;

class ItemShortControllerTest extends TestCase
{
    use RefreshDatabase;

    private ItemShortController $controller;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
        $this->controller = app(ItemShortController::class);
    }

    private function makeItemShort(array $attributes = []): ItemShort
    {
        return ItemShort::factory()->for(MasterUrl::factory())->create($attributes);
    }

    // ===== store() =====

    public function test_store_creates_item_short_and_redirects(): void
    {
        $master = MasterUrl::factory()->create();

        $data = new StoreItemShortData(
            master_url_id: $master->id,
            short_name: 'My API',
            short_url: 'my-api',
            short_token: 'tok-abc123',
        );

        $response = $this->controller->store($data);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertDatabaseHas('item_shorts', [
            'short_name' => 'My API',
            'short_url' => 'my-api',
        ]);
    }

    public function test_store_requires_required_fields_via_http(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/item-shorts', [])
            ->assertSessionHasErrors(['master_url_id', 'short_name', 'short_url', 'short_token']);
    }

    public function test_guest_cannot_store_item_short(): void
    {
        auth()->logout();
        $this->post('/item-shorts', [])->assertRedirect('/login');
    }

    // ===== edit() =====

    public function test_edit_returns_inertia_edit_page(): void
    {
        $itemShort = $this->makeItemShort();

        $response = $this->controller->edit($itemShort);

        $this->assertInstanceOf(Response::class, $response);
        $inertiaRequest = Request::create('/', 'GET', [], [], [], ['HTTP_X_INERTIA' => 'true']);
        $page = json_decode($response->toResponse($inertiaRequest)->getContent(), true);
        $this->assertArrayHasKey('itemShort', $page['props']);
        $this->assertArrayHasKey('masterUrls', $page['props']);
    }

    public function test_guest_cannot_access_edit(): void
    {
        auth()->logout();
        $itemShort = $this->makeItemShort();
        $this->get("/item-shorts/{$itemShort->id}/edit")->assertRedirect('/login');
    }

    // ===== update() =====

    public function test_update_modifies_item_short_and_redirects(): void
    {
        $master = MasterUrl::factory()->create();
        $itemShort = $this->makeItemShort([
            'short_name' => 'Old Name',
            'short_url' => 'old-url',
            'short_token' => 'old-tok',
        ]);

        $data = new UpdateItemShortData(
            master_url_id: $master->id,
            short_name: 'Updated Name',
            short_url: 'updated-url',
            short_token: 'updated-tok',
        );

        $response = $this->controller->update($data, $itemShort);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertDatabaseHas('item_shorts', [
            'id' => $itemShort->id,
            'short_name' => 'Updated Name',
            'short_url' => 'updated-url',
        ]);
    }

    public function test_guest_cannot_update_item_short(): void
    {
        auth()->logout();
        $itemShort = $this->makeItemShort();
        $this->put("/item-shorts/{$itemShort->id}", [])->assertRedirect('/login');
    }

    // ===== updateAllowedEndpoints() =====

    public function test_update_allowed_endpoints_sets_endpoints(): void
    {
        $itemShort = $this->makeItemShort(['allow_endpoints' => null]);
        $request = Request::create('/', 'PATCH', ['allow_endpoints' => ['/api/users', '/api/orders']]);

        $response = $this->controller->updateAllowedEndpoints($request, $itemShort);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertDatabaseHas('item_shorts', [
            'id' => $itemShort->id,
            'allow_endpoints' => json_encode(['/api/users', '/api/orders']),
        ]);
    }

    // ===== destroy() =====

    public function test_destroy_deletes_item_short_and_redirects(): void
    {
        $itemShort = $this->makeItemShort();

        $response = $this->controller->destroy($itemShort);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertDatabaseMissing('item_shorts', ['id' => $itemShort->id]);
    }

    public function test_guest_cannot_destroy_item_short(): void
    {
        auth()->logout();
        $itemShort = $this->makeItemShort();
        $this->delete("/item-shorts/{$itemShort->id}")->assertRedirect('/login');
    }

    // ===== logs() =====

    public function test_logs_returns_inertia_logs_page(): void
    {
        $itemShort = $this->makeItemShort(['short_url' => 'log-short']);
        UrlAccessLog::factory()->count(3)->create(['short_url' => 'log-short']);

        $request = Request::create("/item-shorts/{$itemShort->id}/logs");

        $response = $this->controller->logs($request, $itemShort);

        $this->assertInstanceOf(Response::class, $response);
        $inertiaRequest = Request::create('/', 'GET', [], [], [], ['HTTP_X_INERTIA' => 'true']);
        $page = json_decode($response->toResponse($inertiaRequest)->getContent(), true);
        $this->assertArrayHasKey('logs', $page['props']);
        $this->assertArrayHasKey('stats', $page['props']);
        $this->assertArrayHasKey('filters', $page['props']);
    }

    public function test_logs_passes_filters_from_query_string(): void
    {
        $itemShort = $this->makeItemShort(['short_url' => 'filter-logs-short']);

        $request = Request::create("/item-shorts/{$itemShort->id}/logs", 'GET', [
            'method' => 'POST',
            'status' => 'success',
            'search' => 'some-term',
        ]);

        $response = $this->controller->logs($request, $itemShort);
        $inertiaRequest = Request::create('/', 'GET', [], [], [], ['HTTP_X_INERTIA' => 'true']);
        $page = json_decode($response->toResponse($inertiaRequest)->getContent(), true);

        $this->assertSame('POST', $page['props']['filters']['method']);
        $this->assertSame('success', $page['props']['filters']['status']);
        $this->assertSame('some-term', $page['props']['filters']['search']);
    }

    public function test_guest_cannot_access_logs(): void
    {
        auth()->logout();
        $itemShort = $this->makeItemShort();
        $this->get("/item-shorts/{$itemShort->id}/logs")->assertRedirect('/login');
    }

    // ===== schemas() =====

    public function test_schemas_returns_inertia_schemas_page(): void
    {
        $itemShort = $this->makeItemShort();
        SchemaPayload::factory()->for($itemShort)->create();

        $request = Request::create("/item-shorts/{$itemShort->id}/schemas");

        $response = $this->controller->schemas($request, $itemShort);

        $this->assertInstanceOf(Response::class, $response);
        $inertiaRequest = Request::create('/', 'GET', [], [], [], ['HTTP_X_INERTIA' => 'true']);
        $page = json_decode($response->toResponse($inertiaRequest)->getContent(), true);
        $this->assertArrayHasKey('schemas', $page['props']);
        $this->assertArrayHasKey('itemShort', $page['props']);
    }

    public function test_schemas_returns_json_when_accept_json_header(): void
    {
        $itemShort = $this->makeItemShort();
        SchemaPayload::factory()->for($itemShort)->count(2)->create();

        $request = Request::create(
            "/item-shorts/{$itemShort->id}/schemas",
            'GET',
            [],
            [],
            [],
            ['HTTP_ACCEPT' => 'application/json']
        );

        $response = $this->controller->schemas($request, $itemShort);

        $this->assertInstanceOf(JsonResponse::class, $response);
        $data = $response->getData(true);
        $this->assertArrayHasKey('schemas', $data);
        $this->assertCount(2, $data['schemas']);
    }

    public function test_guest_cannot_access_schemas(): void
    {
        auth()->logout();
        $itemShort = $this->makeItemShort();
        $this->get("/item-shorts/{$itemShort->id}/schemas")->assertRedirect('/login');
    }

    // ===== showLog() =====

    public function test_show_log_returns_json_with_log_data(): void
    {
        $itemShort = $this->makeItemShort(['short_url' => 'show-log-url']);
        $log = UrlAccessLog::factory()->create(['short_url' => 'show-log-url']);

        $request = Request::create("/item-shorts/{$itemShort->id}/logs/{$log->id}");

        $response = $this->controller->showLog($request, $itemShort, $log);

        $this->assertInstanceOf(JsonResponse::class, $response);
        $data = $response->getData(true);
        $this->assertArrayHasKey('log', $data);
        $this->assertSame($log->id, $data['log']['id']);
    }

    public function test_guest_cannot_access_show_log(): void
    {
        auth()->logout();
        $itemShort = $this->makeItemShort(['short_url' => 'show-log-guest']);
        $log = UrlAccessLog::factory()->create(['short_url' => 'show-log-guest']);
        $this->getJson("/item-shorts/{$itemShort->id}/logs/{$log->id}")->assertUnauthorized();
    }

    // ===== destroyLog() =====

    public function test_destroy_log_deletes_log_and_returns_json(): void
    {
        $itemShort = $this->makeItemShort(['short_url' => 'del-log-url']);
        $log = UrlAccessLog::factory()->create(['short_url' => 'del-log-url']);

        $request = Request::create(
            "/item-shorts/{$itemShort->id}/logs/{$log->id}",
            'DELETE',
            [],
            [],
            [],
            ['HTTP_ACCEPT' => 'application/json', 'HTTP_X_REQUESTED_WITH' => 'XMLHttpRequest']
        );

        $response = $this->controller->destroyLog($request, $itemShort, $log);

        $this->assertInstanceOf(JsonResponse::class, $response);
        $this->assertDatabaseMissing('url_access_logs', ['id' => $log->id]);
    }

    public function test_destroy_log_redirects_for_non_json_requests(): void
    {
        $itemShort = $this->makeItemShort(['short_url' => 'del-log-redir']);
        $log = UrlAccessLog::factory()->create(['short_url' => 'del-log-redir']);

        $request = Request::create("/item-shorts/{$itemShort->id}/logs/{$log->id}", 'DELETE');

        $response = $this->controller->destroyLog($request, $itemShort, $log);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertDatabaseMissing('url_access_logs', ['id' => $log->id]);
    }

    public function test_guest_cannot_destroy_log(): void
    {
        auth()->logout();
        $itemShort = $this->makeItemShort(['short_url' => 'del-log-guest']);
        $log = UrlAccessLog::factory()->create(['short_url' => 'del-log-guest']);
        $this->delete("/item-shorts/{$itemShort->id}/logs/{$log->id}")->assertRedirect('/login');
    }
}
