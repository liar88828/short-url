<?php

namespace Tests\Unit\Controllers;

use App\Http\Controllers\Api\V1\SsoProviderApiController;
use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\Role;
use App\Models\SsoApiKey;
use App\Models\User;
use App\Services\SsoApiKeyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class SsoProviderApiControllerTest extends TestCase
{
    use RefreshDatabase;

    private SsoProviderApiController $controller;

    protected function setUp(): void
    {
        parent::setUp();
        $this->controller = new SsoProviderApiController(new SsoApiKeyService);
    }

    public function test_verify_enforces_key_provider_ip_rate_limit_and_permissions(): void
    {
        $missingResp = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'method' => 'GET',
            'path' => '/api/v1/users',
        ]));
        $this->assertSame(401, $missingResp->getStatusCode());

        $plainKey = SsoApiKey::generatePlainKey();
        $apiKey = SsoApiKey::factory()->create([
            'key_hash' => SsoApiKey::hashKey($plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
            'provider' => 'sikadu',
            'allowed_ips' => ['10.0.0.0/8'],
            'permissions' => ['GET:/api/v1/users'],
            'rate_limit' => 1,
        ]);
        RateLimiter::clear('sso-api-key:'.$apiKey->id);

        $wrongProvider = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'key' => $plainKey,
            'method' => 'GET',
            'path' => '/api/v1/users',
            'provider' => 'other',
        ]));
        $this->assertSame(403, $wrongProvider->getStatusCode());

        $blockedIp = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'key' => $plainKey,
            'method' => 'GET',
            'path' => '/api/v1/users',
            'ip' => '192.168.1.5',
        ]));
        $this->assertSame(403, $blockedIp->getStatusCode());

        $okResp = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'key' => $plainKey,
            'method' => 'GET',
            'path' => '/api/v1/users',
            'ip' => '10.1.2.3',
            'provider' => 'sikadu',
        ]));
        $this->assertSame(200, $okResp->getStatusCode());
        $this->assertTrue($okResp->getData(true)['valid']);

        $rateLimitResp = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'key' => $plainKey,
            'method' => 'GET',
            'path' => '/api/v1/users',
            'ip' => '10.1.2.3',
        ]));
        $this->assertSame(429, $rateLimitResp->getStatusCode());

        RateLimiter::clear('sso-api-key:'.$apiKey->id);
        $forbiddenPerm = $this->controller->verify(Request::create('/api/v1/verify', 'POST', [
            'key' => $plainKey,
            'method' => 'DELETE',
            'path' => '/api/v1/users',
            'ip' => '10.1.2.3',
        ]));
        $this->assertSame(403, $forbiddenPerm->getStatusCode());
    }

    public function test_api_key_crud_methods_work_correctly(): void
    {
        $storeResp = $this->controller->storeApiKey(Request::create('/api/v1/api-keys', 'POST', [
            'name' => 'Unit Key',
            'provider' => 'sikadu',
            'rate_limit' => 120,
            'allowed_ips' => ['0.0.0.0/0'],
            'permissions' => ['GET:/api/v1/users'],
        ]));
        $this->assertSame(201, $storeResp->getStatusCode());
        $created = $storeResp->getData(true)['data'];
        $uuid = $created['id'];
        $this->assertNotEmpty($created['key']);

        $listResp = $this->controller->listApiKeys();
        $this->assertSame(200, $listResp->getStatusCode());
        $this->assertCount(1, $listResp->getData(true)['data']);

        $showResp = $this->controller->showApiKey($uuid);
        $this->assertSame('Unit Key', $showResp->getData(true)['data']['name']);

        $updateResp = $this->controller->updateApiKey(Request::create("/api/v1/api-keys/{$uuid}", 'PUT', [
            'name' => 'Updated Unit Key',
            'rate_limit' => 500,
        ]), $uuid);
        $this->assertSame('Updated Unit Key', $updateResp->getData(true)['data']['name']);
        $this->assertSame(500, $updateResp->getData(true)['data']['rate_limit']);

        $destroyResp = $this->controller->destroyApiKey($uuid);
        $this->assertTrue($destroyResp->getData(true)['deleted']);
        $this->assertSame(0, SsoApiKey::query()->count());
    }

    public function test_list_users_show_user_list_applications_and_list_groups(): void
    {
        $user = User::factory()->create();
        $client = OAuthClient::create([
            'name' => 'App One',
            'redirect_uris' => ['http://app-one.test/callback'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);
        $role = Role::factory()->create(['oauth_client_id' => (string) $client->getKey(), 'slug' => 'admin']);
        $group = Group::factory()->create(['name' => 'Dosen', 'slug' => 'dosen']);
        $group->roles()->attach($role->id);
        $user->roles()->attach($role->id);
        $user->groups()->attach($group->id);

        $usersResp = $this->controller->listUsers();
        $this->assertCount(1, $usersResp->getData(true)['data']);

        $showUserResp = $this->controller->showUser($user);
        $this->assertSame($user->email, $showUserResp->getData(true)['data']['email']);

        $appsResp = $this->controller->listApplications();
        $this->assertCount(1, $appsResp->getData(true)['data']);
        $this->assertSame('App One', $appsResp->getData(true)['data'][0]['name']);

        $groupsResp = $this->controller->listGroups();
        $this->assertCount(1, $groupsResp->getData(true)['data']);
        $this->assertSame(['admin'], $groupsResp->getData(true)['data'][0]['roles']);
    }
}
