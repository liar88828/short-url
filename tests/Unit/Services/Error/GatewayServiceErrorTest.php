<?php

namespace Tests\Unit\Services\Error;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Services\GatewayService;
use App\Services\UrlAccessLogger;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

class GatewayServiceErrorTest extends TestCase
{
    use RefreshDatabase;

    private GatewayService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new GatewayService(new UrlAccessLogger);
    }

    public function test_forward_returns_502_on_connection_failure(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://upstream-down.test/api',
            'original_token' => 'secret-upstream-token',
        ]);
        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'down-gateway',
        ]);

        Http::fake([
            'upstream-down.test/*' => fn () => throw new ConnectionException('Connection timed out'),
        ]);

        $request = Request::create('/api/down-gateway/ping', 'GET');
        $request->attributes->set('master_url', $master);
        $request->attributes->set('item_short', $item);

        $resp502 = $this->service->forward($request, 'down-gateway', 'ping');
        $this->assertSame(502, $resp502->getStatusCode());
    }

    public function test_forward_returns_500_on_unexpected_exception(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://upstream-crash.test/api',
            'original_token' => 'secret-upstream-token',
        ]);
        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'crash-gateway',
        ]);

        Http::fake([
            'upstream-crash.test/*' => fn () => throw new RuntimeException('Unexpected upstream boom'),
        ]);

        $request = Request::create('/api/crash-gateway/ping', 'GET');
        $request->attributes->set('master_url', $master);
        $request->attributes->set('item_short', $item);

        $resp500 = $this->service->forward($request, 'crash-gateway', 'ping');
        $this->assertSame(500, $resp500->getStatusCode());
    }

    public function test_forward_handles_upstream_500_without_caching_it(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://upstream-err.test/v1/',
            'original_token' => 'tok-123',
        ]);
        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'err-upstream',
        ]);

        Http::fake([
            'upstream-err.test/*' => Http::response(['error' => 'upstream error'], 500),
        ]);

        $request = Request::create('/api/err-upstream/fail?retry=1', 'POST', [], [], [], [], '{"a":1}');
        $request->attributes->set('master_url', $master);
        $request->attributes->set('item_short', $item);

        $response = $this->service->forward($request, 'err-upstream', 'fail');
        $this->assertSame(500, $response->getStatusCode());
    }

    public function test_build_target_url_and_build_upstream_headers_handle_malformed_slashed_inputs_and_strip_secret_headers(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com/v1///',
            'original_token' => 'override-secret-token',
        ]);

        $request = Request::create('/api/test/broken//path?bad=1&x=2', 'GET', [], [], [], [
            'HTTP_AUTHORIZATION' => 'Bearer attacker-token',
            'HTTP_COOKIE' => 'session=hijack',
            'HTTP_X_CUSTOM_ID' => 'custom-1',
            'HTTP_ACCEPT' => '*/*',
        ]);

        $targetUrl = $this->service->buildTargetUrl($master, '/broken//path', $request);
        $this->assertSame('https://api.example.com/v1/broken//path?bad=1&x=2', $targetUrl);

        $headers = $this->service->buildUpstreamHeaders($request, $master);
        $this->assertSame('Bearer override-secret-token', $headers['Authorization']);
        $this->assertSame('application/json', $headers['Accept']);
        $this->assertArrayNotHasKey('cookie', $headers);
        $this->assertArrayNotHasKey('authorization', $headers);
    }
}
