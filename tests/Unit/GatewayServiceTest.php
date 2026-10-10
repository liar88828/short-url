<?php

namespace Tests\Unit;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Services\GatewayService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GatewayServiceTest extends TestCase
{
    use RefreshDatabase;

    private GatewayService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = app(GatewayService::class);
    }

    public function test_build_target_url_combines_url_subpath_and_query_string(): void
    {
        $master = new MasterUrl;
        $master->original_url = 'https://api.example.com/v1/';

        $request = Request::create('/myapi/users?status=active', 'GET');

        $targetUrl = $this->service->buildTargetUrl($master, 'users', $request);

        $this->assertSame('https://api.example.com/v1/users?status=active', $targetUrl);
    }

    public function test_build_upstream_headers_sets_bearer_token_and_filters_unwanted_headers(): void
    {
        $master = new MasterUrl;
        $master->original_token = 'secret_upstream_token_123';

        $request = Request::create('/test', 'GET', [], [], [], [
            'HTTP_HOST' => 'mygateway.test',
            'HTTP_AUTHORIZATION' => 'Bearer client_token',
            'HTTP_ACCEPT' => 'application/json',
            'HTTP_X_CUSTOM_HEADER' => 'CustomValue',
        ]);

        $headers = $this->service->buildUpstreamHeaders($request, $master);

        $this->assertSame('Bearer secret_upstream_token_123', $headers['Authorization']);
        $this->assertSame('application/json', $headers['Accept']);
        $this->assertSame('CustomValue', $headers['x-custom-header']);
        $this->assertArrayNotHasKey('host', $headers);
    }

    public function test_forward_serves_mock_response_when_schema_is_mock_ready(): void
    {
        $master = MasterUrl::factory()->create();
        $item = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'mock-svc']);

        SchemaPayload::factory()->create([
            'item_short_id' => $item->id,
            'sub_path' => 'products',
            'http_method' => 'GET',
            'mock_response' => ['status' => 'mocked', 'items' => []],
            'is_mock_enabled' => true,
            'validated_at' => now(),
        ]);

        $request = Request::create('/mock-svc/products', 'GET');
        $request->attributes->set('master_url', $master);
        $request->attributes->set('item_short', $item);

        $response = $this->service->forward($request, 'mock-svc', 'products');

        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame('true', $response->headers->get('X-Mock-Response'));
        $this->assertStringContainsString('mocked', (string) $response->getContent());
    }

    public function test_forward_sends_http_request_upstream(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.upstream.com',
            'original_token' => 'upstream-token',
        ]);
        $item = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'proxy-svc']);

        Http::fake([
            'api.upstream.com/*' => Http::response(['upstream_data' => 'success'], 200),
        ]);

        $request = Request::create('/proxy-svc/users', 'GET');
        $request->attributes->set('master_url', $master);
        $request->attributes->set('item_short', $item);

        $response = $this->service->forward($request, 'proxy-svc', 'users');

        $this->assertSame(200, $response->getStatusCode());
        $this->assertStringContainsString('upstream_data', (string) $response->getContent());
    }
}
