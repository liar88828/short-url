<?php

namespace Tests\Unit\Controllers\Error;

use App\Data\Validate\SchemaPayloadData;
use App\Data\Validate\UpdateGlobalSettingData;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GatewayController;
use App\Http\Controllers\GlobalSettingController;
use App\Http\Controllers\SandboxController;
use App\Http\Controllers\SchemaPayloadController;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\User;
use App\Services\DashboardService;
use App\Services\GatewayService;
use App\Services\ItemShortService;
use App\Services\SandboxService;
use App\Services\SchemaPayloadService;
use App\Services\UrlAccessLogger;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Inertia\Response as InertiaResponse;
use Tests\TestCase;

class CoreControllersErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_and_sandbox_controllers_render_empty_states(): void
    {
        $dashboard = new DashboardController(new DashboardService);
        $this->assertInstanceOf(InertiaResponse::class, $dashboard->index());

        $sandbox = new SandboxController(new SandboxService);
        $this->assertInstanceOf(InertiaResponse::class, $sandbox->index());
    }

    public function test_gateway_controller_forward_returns_502_when_upstream_fails(): void
    {
        $master = MasterUrl::factory()->create(['original_url' => 'https://unreachable.test/api']);
        $item = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'err-gw']);

        Http::fake([
            'unreachable.test/*' => fn () => throw new ConnectionException('Down'),
        ]);

        $req = Request::create('/api/err-gw/users', 'GET');
        $req->attributes->set('master_url', $master);
        $req->attributes->set('item_short', $item);

        $controller = new GatewayController(new GatewayService(new UrlAccessLogger));
        $response = $controller->forward($req, 'err-gw', 'users');

        $this->assertSame(502, $response->getStatusCode());
    }

    public function test_global_setting_controller_index_and_update_with_disabling_flags(): void
    {
        $controller = new GlobalSettingController;
        $this->assertInstanceOf(InertiaResponse::class, $controller->index());

        $dto = UpdateGlobalSettingData::from([
            'is_log_enabled' => false,
            'is_cache_enabled' => false,
            'cache_ttl_seconds' => 1,
            'is_api_v1_block_enabled' => false,
            'is_observability_traces_enabled' => false,
        ]);

        $response = $controller->update($dto);
        $this->assertTrue($response->isRedirect());
    }

    public function test_schema_payload_controller_handles_empty_filters_json_store_and_destroy(): void
    {
        $controller = new SchemaPayloadController(new SchemaPayloadService, new ItemShortService);
        $user = User::factory()->create();

        $indexResp = $controller->index(Request::create('/schemas', 'GET', [
            'search' => 'missing-schema',
            'status' => 'unvalidated',
        ]));
        $this->assertInstanceOf(InertiaResponse::class, $indexResp);

        $master = MasterUrl::factory()->create();
        $item = ItemShort::factory()->create(['master_url_id' => $master->id]);

        $storeReq = Request::create('/schema-payloads', 'POST', [], [], [], ['HTTP_ACCEPT' => 'application/json']);
        $storeReq->setUserResolver(fn () => $user);

        $data = SchemaPayloadData::from([
            'item_short_id' => $item->id,
            'sub_path' => 'err/test',
            'http_method' => 'POST',
            'response_schema' => null,
        ]);

        $storeResp = $controller->store($data, $storeReq);
        $this->assertSame(200, $storeResp->getStatusCode());

        /** @var SchemaPayload $schema */
        $schema = SchemaPayload::query()->firstOrFail();
        $destroyResp = $controller->destroy($schema);
        $this->assertTrue($destroyResp->isRedirect());
        $this->assertSame(0, SchemaPayload::query()->count());
    }
}
