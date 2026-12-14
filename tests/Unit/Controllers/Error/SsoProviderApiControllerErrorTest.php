<?php

namespace Tests\Unit\Controllers\Error;

use App\Http\Controllers\Api\V1\SsoProviderApiController;
use App\Models\SsoApiKey;
use App\Models\User;
use App\Services\SsoApiKeyService;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class SsoProviderApiControllerErrorTest extends TestCase
{
    use RefreshDatabase;

    private SsoProviderApiController $controller;

    protected function setUp(): void
    {
        parent::setUp();
        $this->controller = new SsoProviderApiController(new SsoApiKeyService);
    }

    public function test_verify_rejects_missing_invalid_wrong_provider_blocked_ip_rate_limited_and_forbidden_requests(): void
    {
        $missing = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'method' => 'GET',
            'path' => '/api/v1/users',
        ]));
        $this->assertSame(401, $missing->getStatusCode());

        $unknown = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'key' => 'unknown-key',
            'method' => 'GET',
            'path' => '/api/v1/users',
        ]));
        $this->assertSame(401, $unknown->getStatusCode());

        $plainKey = SsoApiKey::generatePlainKey();
        $apiKey = SsoApiKey::factory()->create([
            'key_hash' => SsoApiKey::hashKey($plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
            'provider' => 'provider-a',
            'allowed_ips' => ['10.10.0.0/16'],
            'permissions' => ['GET:/api/v1/users'],
            'rate_limit' => 1,
        ]);
        RateLimiter::clear('sso-api-key:'.$apiKey->id);

        $wrongProvider = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'key' => $plainKey,
            'method' => 'GET',
            'path' => '/api/v1/users',
            'provider' => 'provider-b',
        ]));
        $this->assertSame(403, $wrongProvider->getStatusCode());

        $disallowedIp = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'key' => $plainKey,
            'method' => 'GET',
            'path' => '/api/v1/users',
            'ip' => '172.16.0.1',
        ]));
        $this->assertSame(403, $disallowedIp->getStatusCode());

        $forbiddenPerm = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'key' => $plainKey,
            'method' => 'POST',
            'path' => '/api/v1/users',
            'ip' => '10.10.1.5',
        ]));
        $this->assertSame(403, $forbiddenPerm->getStatusCode());

        $rateExceeded = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'key' => $plainKey,
            'method' => 'GET',
            'path' => '/api/v1/users',
            'ip' => '10.10.1.5',
        ]));
        $this->assertSame(429, $rateExceeded->getStatusCode());
    }

    public function test_api_key_crud_handles_empty_lists_validation_failures_and_missing_uuids(): void
    {
        $this->assertSame([], $this->controller->listApiKeys()->getData(true)['data']);
        $this->assertSame([], $this->controller->listUsers()->getData(true)['data']);
        $this->assertSame([], $this->controller->listApplications()->getData(true)['data']);
        $this->assertSame([], $this->controller->listGroups()->getData(true)['data']);

        $user = User::factory()->create();
        $this->assertSame($user->id, $this->controller->showUser($user)->getData(true)['data']['id']);

        try {
            $this->controller->storeApiKey(Request::create('/api/v1/api-keys', 'POST', []));
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('name', $e->errors());
        }

        try {
            $this->controller->showApiKey('missing-uuid');
            $this->fail('Expected ModelNotFoundException on showApiKey');
        } catch (ModelNotFoundException) {
            $this->assertTrue(true);
        }

        try {
            $this->controller->updateApiKey(Request::create('/api/v1/api-keys/missing', 'PUT', ['name' => 'X']), 'missing-uuid');
            $this->fail('Expected ModelNotFoundException on updateApiKey');
        } catch (ModelNotFoundException) {
            $this->assertTrue(true);
        }

        $this->expectException(ModelNotFoundException::class);
        $this->controller->destroyApiKey('missing-uuid');
    }
}
