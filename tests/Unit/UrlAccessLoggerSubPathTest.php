<?php

namespace Tests\Unit;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\UrlAccessLog;
use App\Services\UrlAccessLogger;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Tests\TestCase;

/**
 * Unit-level coverage of UrlAccessLogger::extractSubPath().
 *
 * Because extractSubPath() is private we verify its output indirectly through
 * the sub_path column written to url_access_logs.
 */
class UrlAccessLoggerSubPathTest extends TestCase
{
    use RefreshDatabase;

    private UrlAccessLogger $logger;

    protected function setUp(): void
    {
        parent::setUp();
        $this->logger = new UrlAccessLogger;
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private function makeRequest(string $path, string $method = 'GET'): Request
    {
        $request = Request::create("/{$path}", $method);
        // Simulate the route parameter that middleware sets
        $request->setRouteResolver(function () use ($path) {
            $shortCode = explode('/', $path)[0];
            $route = new \Illuminate\Routing\Route([$shortCode], "/{$path}", []);
            $route->bind(Request::create("/{$path}"));
            $route->setParameter('shortCode', $shortCode);

            return $route;
        });

        return $request;
    }

    private function makeItemShort(string $shortUrl = 'myapi'): ItemShort
    {
        $master = MasterUrl::factory()->create(['original_url' => 'https://api.example.com']);

        return ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => $shortUrl,
            'short_token'   => 'token',
        ]);
    }

    // -------------------------------------------------------------------------
    // sub_path extraction cases
    // -------------------------------------------------------------------------

    public function test_single_segment_sub_path_is_extracted(): void
    {
        $item = $this->makeItemShort('myapi');
        $request = $this->makeRequest('myapi/users');

        $this->logger->logSuccess($request, $item, 'https://api.example.com/users', 200, 0);

        $this->assertDatabaseHas('url_access_logs', [
            'short_url' => 'myapi',
            'sub_path'  => 'users',
        ]);
    }

    public function test_deep_nested_sub_path_is_extracted(): void
    {
        $item = $this->makeItemShort('myapi');
        $request = $this->makeRequest('myapi/orders/5/items');

        $this->logger->logSuccess($request, $item, 'https://api.example.com/orders/5/items', 200, 0);

        $this->assertDatabaseHas('url_access_logs', [
            'short_url' => 'myapi',
            'sub_path'  => 'orders/5/items',
        ]);
    }

    public function test_sub_path_is_null_when_request_hits_root_of_short_url(): void
    {
        $item = $this->makeItemShort('myapi');
        $request = $this->makeRequest('myapi');

        $this->logger->logSuccess($request, $item, 'https://api.example.com', 200, 0);

        $this->assertDatabaseHas('url_access_logs', [
            'short_url' => 'myapi',
            'sub_path'  => null,
        ]);
    }

    public function test_sub_path_is_null_when_short_code_is_empty(): void
    {
        $item = $this->makeItemShort('');
        $request = Request::create('/some/path');

        // Empty short_url → extractSubPath returns null
        $this->logger->logSuccess($request, $item, 'https://api.example.com', 200, 0);

        $this->assertDatabaseHas('url_access_logs', [
            'sub_path' => null,
        ]);
    }

    public function test_auth_failure_sub_path_single_segment(): void
    {
        $request = $this->makeRequest('myapi/profile');

        $this->logger->logAuthFailure($request, 'invalid_token', 401);

        $this->assertDatabaseHas('url_access_logs', [
            'short_url'      => 'myapi',
            'sub_path'       => 'profile',
            'failure_reason' => 'invalid_token',
        ]);
    }

    public function test_auth_failure_sub_path_is_null_at_root(): void
    {
        $request = $this->makeRequest('myapi');

        $this->logger->logAuthFailure($request, 'missing_token', 401);

        $this->assertDatabaseHas('url_access_logs', [
            'short_url'      => 'myapi',
            'sub_path'       => null,
            'failure_reason' => 'missing_token',
        ]);
    }
}
