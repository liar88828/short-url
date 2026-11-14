<?php

namespace Tests\Unit;

use App\Models\GlobalSetting;
use App\Models\ItemShort;
use App\Models\MasterUrl;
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

    public function test_forward_strips_hop_by_hop_response_headers_case_insensitively(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.upstream.com',
            'original_token' => 'upstream-token',
        ]);
        $item = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'proxy-svc']);

        Http::fake([
            'api.upstream.com/*' => Http::response(['ok' => true], 200, [
                'Content-Type' => 'application/json',
                'Transfer-Encoding' => 'chunked',
                'Content-Encoding' => 'gzip',
                'Content-Length' => '999',
                'Connection' => 'keep-alive',
                'Keep-Alive' => 'timeout=5',
                'X-Custom-Header' => 'preserved',
            ]),
        ]);

        $request = Request::create('/proxy-svc/users', 'GET');
        $request->attributes->set('master_url', $master);
        $request->attributes->set('item_short', $item);

        $response = $this->service->forward($request, 'proxy-svc', 'users');

        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame('preserved', $response->headers->get('X-Custom-Header'));
        $this->assertFalse($response->headers->has('Transfer-Encoding'));
        $this->assertFalse($response->headers->has('Content-Encoding'));
        $this->assertFalse($response->headers->has('Content-Length'));
        $this->assertFalse($response->headers->has('Connection'));
        $this->assertFalse($response->headers->has('Keep-Alive'));
    }

    public function test_forward_caches_every_2xx_response_when_global_cache_is_enabled(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.upstream.com',
            'original_token' => 'upstream-token',
        ]);
        $item = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'proxy-cache']);

        Http::fake([
            'api.upstream.com/*' => Http::sequence()
                ->push(['call' => 1], 200)
                ->push(['created' => 2], 201)
                ->push(['call' => 3], 200),
        ]);

        $makeReq = function (string $uri, string $method, string $body = '') use ($master, $item): Request {
            $req = Request::create($uri, $method, [], [], [], [], $body);
            $req->attributes->set('master_url', $master);
            $req->attributes->set('item_short', $item);

            return $req;
        };

        // GET 200 without SchemaPayload -> caches on MISS, serves HIT on repeat
        $getFirst = $this->service->forward($makeReq('/proxy-cache/users', 'GET'), 'proxy-cache', 'users');
        $getSecond = $this->service->forward($makeReq('/proxy-cache/users', 'GET'), 'proxy-cache', 'users');

        $this->assertSame('MISS', $getFirst->headers->get('X-Gateway-Cache'));
        $this->assertSame('HIT', $getSecond->headers->get('X-Gateway-Cache'));
        $this->assertStringContainsString('"call":1', (string) $getSecond->getContent());

        // POST 201 -> caches by body, serves HIT on matching body
        $postFirst = $this->service->forward($makeReq('/proxy-cache/orders', 'POST', '{"a":1}'), 'proxy-cache', 'orders');
        $postSecond = $this->service->forward($makeReq('/proxy-cache/orders', 'POST', '{"a":1}'), 'proxy-cache', 'orders');

        $this->assertSame(201, $postFirst->getStatusCode());
        $this->assertSame('MISS', $postFirst->headers->get('X-Gateway-Cache'));
        $this->assertSame(201, $postSecond->getStatusCode());
        $this->assertSame('HIT', $postSecond->headers->get('X-Gateway-Cache'));
        $this->assertStringContainsString('"created":2', (string) $postSecond->getContent());
    }

    public function test_forward_does_not_cache_non_2xx_responses(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.upstream.com',
            'original_token' => 'upstream-token',
        ]);
        $item = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'proxy-err']);

        Http::fake([
            'api.upstream.com/*' => Http::sequence()
                ->push(['error' => 'first'], 500)
                ->push(['error' => 'second'], 500),
        ]);

        $req1 = Request::create('/proxy-err/fail', 'GET');
        $req1->attributes->set('master_url', $master);
        $req1->attributes->set('item_short', $item);

        $req2 = Request::create('/proxy-err/fail', 'GET');
        $req2->attributes->set('master_url', $master);
        $req2->attributes->set('item_short', $item);

        $first = $this->service->forward($req1, 'proxy-err', 'fail');
        $second = $this->service->forward($req2, 'proxy-err', 'fail');

        $this->assertStringContainsString('"error":"first"', (string) $first->getContent());
        $this->assertStringContainsString('"error":"second"', (string) $second->getContent());
        $this->assertSame('MISS', $second->headers->get('X-Gateway-Cache'));
    }

    public function test_forward_respects_global_cache_ttl_seconds(): void
    {
        GlobalSetting::current()->update([
            'is_cache_enabled' => true,
            'cache_ttl_seconds' => 30,
        ]);

        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.upstream.com',
            'original_token' => 'upstream-token',
        ]);
        $item = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'proxy-ttl']);

        Http::fake([
            'api.upstream.com/*' => Http::sequence()
                ->push(['call' => 1], 200)
                ->push(['call' => 2], 200),
        ]);

        $makeReq = function () use ($master, $item): Request {
            $req = Request::create('/proxy-ttl/ping', 'GET');
            $req->attributes->set('master_url', $master);
            $req->attributes->set('item_short', $item);

            return $req;
        };

        $first = $this->service->forward($makeReq(), 'proxy-ttl', 'ping');
        $this->assertSame('MISS', $first->headers->get('X-Gateway-Cache'));

        $this->travel(20)->seconds();
        $hit = $this->service->forward($makeReq(), 'proxy-ttl', 'ping');
        $this->assertSame('HIT', $hit->headers->get('X-Gateway-Cache'));
        $this->assertStringContainsString('"call":1', (string) $hit->getContent());

        $this->travel(15)->seconds();
        $expiredMiss = $this->service->forward($makeReq(), 'proxy-ttl', 'ping');
        $this->assertSame('MISS', $expiredMiss->headers->get('X-Gateway-Cache'));
        $this->assertStringContainsString('"call":2', (string) $expiredMiss->getContent());
    }
}
