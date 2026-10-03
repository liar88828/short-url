<?php

namespace Tests\Feature;

use App\Http\Controllers\GatewayController;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GatewayForwardTest extends TestCase
{
    use RefreshDatabase;

    public function test_valid_token_forwards_get_request(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'secret-master-token',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'myapi',
            'short_token' => 'valid-client-token',
        ]);

        Http::fake([
            'api.example.com' => Http::response(['data' => 'ok'], 200),
        ]);

        $response = $this->withToken('valid-client-token')
            ->getJson('/myapi');

        $response->assertStatus(200);

        Http::assertSent(function (Request $request) {
            return $request->hasHeader('Authorization', 'Bearer secret-master-token');
        });
    }

    public function test_invalid_token_returns_401(): void
    {
        ItemShort::factory()->create([
            'short_url' => 'myapi',
            'short_token' => 'correct-token',
        ]);

        $response = $this->withToken('wrong-token')
            ->getJson('/myapi');

        $response->assertStatus(401);
    }

    public function test_missing_token_returns_401(): void
    {
        ItemShort::factory()->create([
            'short_url' => 'myapi',
        ]);

        $response = $this->getJson('/myapi');

        $response->assertStatus(401);
    }

    public function test_expired_token_returns_401(): void
    {
        ItemShort::factory()->expired()->create([
            'short_url' => 'myapi',
            'short_token' => 'expired-token',
        ]);

        $response = $this->withToken('expired-token')
            ->getJson('/myapi');

        $response->assertStatus(401);
        $response->assertJsonFragment(['message' => 'Unauthorized. This short URL has expired.']);
    }

    public function test_active_expiry_still_works(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'master-secret',
        ]);

        ItemShort::factory()->expiresIn(24)->create([
            'master_url_id' => $master->id,
            'short_url' => 'myapi',
            'short_token' => 'not-expired-token',
        ]);

        Http::fake([
            'api.example.com' => Http::response(['ok' => true], 200),
        ]);

        $response = $this->withToken('not-expired-token')
            ->getJson('/myapi');

        $response->assertStatus(200);
    }

    public function test_forwards_post_with_body(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'master-secret',
        ]);

        ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'myapi',
            'short_token' => 'valid-token',
        ]);

        Http::fake([
            'api.example.com' => Http::response(['created' => true], 201),
        ]);

        $response = $this->withToken('valid-token')
            ->postJson('/myapi', ['name' => 'test']);

        $response->assertStatus(201);

        Http::assertSent(function (Request $request) {
            return $request->method() === 'POST'
                && $request->hasHeader('Authorization', 'Bearer master-secret');
        });
    }

    public function test_forwards_sub_path(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'master-secret',
        ]);

        ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'myapi',
            'short_token' => 'valid-token',
        ]);

        Http::fake([
            'api.example.com/users/42' => Http::response(['id' => 42], 200),
        ]);

        $response = $this->withToken('valid-token')
            ->getJson('/myapi/users/42');

        $response->assertStatus(200);

        Http::assertSent(function (Request $request) {
            return str_contains($request->url(), '/users/42');
        });
    }

    public function test_forwards_query_string(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'master-secret',
        ]);

        ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'myapi',
            'short_token' => 'valid-token',
        ]);

        Http::fake([
            'api.example.com*' => Http::response(['data' => []], 200),
        ]);

        $response = $this->withToken('valid-token')
            ->getJson('/myapi?page=2&limit=10');

        $response->assertStatus(200);

        Http::assertSent(function (Request $request) {
            return str_contains($request->url(), 'page=2') && str_contains($request->url(), 'limit=10');
        });
    }

    public function test_disallowed_method_returns_405(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'master-secret',
        ]);

        ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'readonly-api',
            'short_token' => 'valid-token',
            'allow_method' => ['GET'],
        ]);

        $response = $this->withToken('valid-token')
            ->postJson('/readonly-api', ['data' => 'test']);

        $response->assertStatus(405);
        $response->assertJsonFragment([
            'message' => 'Method POST is not allowed for this short URL.',
        ]);
    }

    public function test_explicit_allowed_method_succeeds(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'master-secret',
        ]);

        ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'getonly-api',
            'short_token' => 'valid-token',
            'allow_method' => ['GET'],
        ]);

        Http::fake([
            'api.example.com*' => Http::response(['success' => true], 200),
        ]);

        $response = $this->withToken('valid-token')
            ->getJson('/getonly-api');

        $response->assertStatus(200);
    }

    public function test_mock_enabled_endpoint_automatically_serves_fake_mock_data(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'master-secret',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'mock-api',
            'short_token' => 'valid-token',
        ]);

        SchemaPayload::create([
            'item_short_id' => $item->id,
            'sub_path' => 'users',
            'http_method' => 'GET',
            'mock_response' => ['status' => 'mocked', 'data' => [['id' => 1, 'name' => 'Fake User']]],
            'mock_status_code' => 200,
            'is_mock_enabled' => true,
            'validated_at' => now(),
        ]);

        $response = $this->withToken('valid-token')
            ->getJson('/mock-api/users');

        $response->assertStatus(200);
        $response->assertHeader('X-Mock-Response', 'true');
        $response->assertJson([
            'status' => 'mocked',
            'data' => [
                ['id' => 1, 'name' => 'Fake User'],
            ],
        ]);
    }

    public function test_string_fake_or_query_fake_automatically_serves_mock_when_schema_exists(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'master-secret',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'dynamic-api',
            'short_token' => 'valid-token',
        ]);

        SchemaPayload::create([
            'item_short_id' => $item->id,
            'sub_path' => 'products',
            'http_method' => 'GET',
            'mock_response' => ['type' => 'fake_products', 'count' => 5],
            'mock_status_code' => 200,
            'is_mock_enabled' => false, // disabled by default, but requested via fake query/path
            'validated_at' => now(),
        ]);

        // Requesting with ?fake=1
        $response1 = $this->withToken('valid-token')
            ->getJson('/dynamic-api/products?fake=1');

        $response1->assertStatus(200);
        $response1->assertHeader('X-Mock-Response', 'true');
        $response1->assertJson(['type' => 'fake_products', 'count' => 5]);

        // Requesting with /fake suffix in sub-path
        $response2 = $this->withToken('valid-token')
            ->getJson('/dynamic-api/products/fake');

        $response2->assertStatus(200);
        $response2->assertHeader('X-Mock-Response', 'true');
        $response2->assertJson(['type' => 'fake_products', 'count' => 5]);
    }

    public function test_faker_enabled_endpoint_generates_dynamic_random_data(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'master-secret',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'faker-api',
            'short_token' => 'valid-token',
        ]);

        SchemaPayload::create([
            'item_short_id' => $item->id,
            'sub_path' => 'users',
            'http_method' => 'GET',
            'mock_response' => ['id' => 1, 'name' => 'Static Name'],
            'mock_faker' => [
                ['key' => 'id', 'faker_method' => 'fake()->randomNumber(5, true)'],
                ['key' => 'name', 'faker_method' => 'fake()->name()'],
                ['key' => 'email', 'faker_method' => 'fake()->safeEmail()'],
            ],
            'mock_status_code' => 200,
            'is_mock_enabled' => true,
            'use_faker' => true,
            'validated_at' => now(),
        ]);

        $response1 = $this->withToken('valid-token')
            ->getJson('/faker-api/users');

        $response1->assertStatus(200);
        $response1->assertHeader('X-Mock-Response', 'true');
        $response1->assertHeader('X-Mock-Type', 'faker');
        $data1 = $response1->json();
        $this->assertArrayHasKey('id', $data1[0]);
        $this->assertArrayHasKey('name', $data1[0]);
        $this->assertArrayHasKey('email', $data1[0]);

        $response2 = $this->withToken('valid-token')
            ->getJson('/faker-api/users');

        $data2 = $response2->json();
        $this->assertNotEmpty($data2);
    }

    public function test_cache_enabled_endpoint_caches_responses(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'master-secret',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'cached-api',
            'short_token' => 'valid-token',
        ]);

        SchemaPayload::create([
            'item_short_id' => $item->id,
            'sub_path' => 'cached-data',
            'http_method' => 'GET',
            'mock_response' => ['message' => 'cached mock result'],
            'mock_status_code' => 200,
            'is_mock_enabled' => true,
            'use_faker' => false,
            'is_cache' => true,
            'validated_at' => now(),
        ]);

        // First request should be MISS
        $response1 = $this->withToken('valid-token')
            ->getJson('/cached-api/cached-data');

        $response1->assertStatus(200);
        $response1->assertHeader('X-Gateway-Cache', 'MISS');
        $response1->assertJson(['message' => 'cached mock result']);

        // Second request should be HIT
        $response2 = $this->withToken('valid-token')
            ->getJson('/cached-api/cached-data');

        $response2->assertStatus(200);
        $response2->assertHeader('X-Gateway-Cache', 'HIT');
        $response2->assertJson(['message' => 'cached mock result']);
    }

    public function test_controller_forward_method_directly(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
            'original_token' => 'secret-master-token',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'direct-forward-api',
            'short_token' => 'valid-token',
        ]);

        Http::fake([
            'api.example.com/*' => Http::response(['data' => 'success'], 200),
        ]);

        $request = \Illuminate\Http\Request::create('/direct-forward-api/users', 'GET');
        $request->attributes->set('master_url', $master);
        $request->attributes->set('item_short', $item);

        $controller = app(GatewayController::class);
        $response = $controller->forward($request, 'direct-forward-api', 'users');

        $this->assertSame(200, $response->getStatusCode());
    }
}
