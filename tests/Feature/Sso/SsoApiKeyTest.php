<?php

namespace Tests\Feature\Sso;

use App\Models\SsoApiKey;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SsoApiKeyTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_crud_and_regenerate_sso_api_keys(): void
    {
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->post(route('sso.api-keys.store'), [
                'name' => 'API SIKADU LOKAL',
                'provider' => '9b2d8912-ee28-4833-a9d7-310bc11f42c7',
                'rate_limit' => 6000,
                'allowed_ips' => "0.0.0.0/0\n10.10.1.0/24",
                'permissions' => "GET:/api/jadwal-kuliah\nGET:/api/sikube/cpmk/{idkejuruan}",
            ])
            ->assertRedirect(route('sso.api-keys.index'));

        $apiKey = SsoApiKey::query()->where('name', 'API SIKADU LOKAL')->firstOrFail();
        $this->assertTrue(Str::isUuid($apiKey->uuid));
        $this->assertSame(6000, $apiKey->rate_limit);
        $this->assertSame(['0.0.0.0/0', '10.10.1.0/24'], $apiKey->allowed_ips);
        $this->assertSame(['GET:/api/jadwal-kuliah', 'GET:/api/sikube/cpmk/{idkejuruan}'], $apiKey->permissions);

        $originalPlain = $apiKey->encrypted_key;
        $this->assertSame(64, strlen($originalPlain));

        $this->actingAs($admin)
            ->get(route('sso.api-keys.index', ['search' => 'SIKADU']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sso/api-keys/index')
                ->has('apiKeys.data', 1)
                ->where('apiKeys.data.0.name', 'API SIKADU LOKAL')
                ->where('apiKeys.data.0.masked_key', '...'.substr($originalPlain, -10))
                ->where('apiKeys.data.0.plain_key', $originalPlain)
                ->where('apiKeys.data.0.rate_limit', 6000)
            );

        $this->actingAs($admin)
            ->patch(route('sso.api-keys.update', $apiKey), [
                'name' => 'API SIKADU PROD',
                'regenerate_key' => true,
                'provider' => '',
                'rate_limit' => 120,
                'allowed_ips' => '192.168.1.10',
                'permissions' => 'GET:/api/v1/users',
            ])
            ->assertRedirect(route('sso.api-keys.index'));

        $apiKey->refresh();
        $this->assertSame('API SIKADU PROD', $apiKey->name);
        $this->assertNull($apiKey->provider);
        $this->assertSame(120, $apiKey->rate_limit);
        $this->assertNotSame($originalPlain, $apiKey->encrypted_key);

        $this->actingAs($admin)
            ->delete(route('sso.api-keys.destroy', $apiKey))
            ->assertRedirect(route('sso.api-keys.index'));

        $this->assertDatabaseMissing('sso_api_keys', ['id' => $apiKey->id]);
    }

    public function test_api_key_validation_rejects_invalid_ip_and_permission_format(): void
    {
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->post(route('sso.api-keys.store'), [
                'name' => 'Invalid Key',
                'rate_limit' => 60,
                'allowed_ips' => 'not-an-ip',
                'permissions' => 'invalid-permission',
            ])
            ->assertSessionHasErrors(['allowed_ips', 'permissions']);
    }

    public function test_v1_internal_api_enforces_key_ip_permissions_and_rate_limit(): void
    {
        $targetUser = User::factory()->create(['name' => 'Target User']);
        $plainKey = SsoApiKey::generatePlainKey();

        $apiKey = SsoApiKey::query()->create([
            'name' => 'Internal Sync',
            'key_hash' => SsoApiKey::hashKey($plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
            'provider' => null,
            'rate_limit' => 2,
            'allowed_ips' => ['10.10.1.0/24'],
            'permissions' => ['GET:/api/v1/users/{user}'],
        ]);

        $this->getJson("/api/v1/users/{$targetUser->id}")->assertUnauthorized();

        $this->withHeaders(['X-API-Key' => 'wrong-key'])
            ->getJson("/api/v1/users/{$targetUser->id}")
            ->assertUnauthorized();

        $this->withServerVariables(['REMOTE_ADDR' => '192.168.5.5'])
            ->withHeaders(['X-API-Key' => $plainKey])
            ->getJson("/api/v1/users/{$targetUser->id}")
            ->assertForbidden();

        $this->withServerVariables(['REMOTE_ADDR' => '10.10.1.42'])
            ->withHeaders(['X-API-Key' => $plainKey])
            ->getJson('/api/v1/applications')
            ->assertForbidden();

        $this->withServerVariables(['REMOTE_ADDR' => '10.10.1.42'])
            ->withHeaders(['X-API-Key' => $plainKey])
            ->getJson("/api/v1/users/{$targetUser->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $targetUser->id)
            ->assertHeader('X-RateLimit-Limit', '2')
            ->assertHeader('X-RateLimit-Remaining', '0');

        $this->assertNotNull($apiKey->fresh()?->last_used_at);

        $this->withServerVariables(['REMOTE_ADDR' => '10.10.1.42'])
            ->withHeaders(['X-API-Key' => $plainKey])
            ->getJson("/api/v1/users/{$targetUser->id}")
            ->assertStatus(429);
    }

    public function test_external_provider_verify_endpoint_validates_route_pattern_and_provider(): void
    {
        $plainKey = SsoApiKey::generatePlainKey();
        $providerId = '9b2d8912-ee28-4833-a9d7-310bc11f42c7';

        SsoApiKey::query()->create([
            'name' => 'API SIKADU LOKAL',
            'key_hash' => SsoApiKey::hashKey($plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
            'provider' => $providerId,
            'rate_limit' => 6000,
            'allowed_ips' => ['0.0.0.0/0'],
            'permissions' => ['GET:/api/sikube/cpmk/{idkejuruan}'],
        ]);

        $this->withHeaders(['X-API-Key' => $plainKey])
            ->postJson('/api/v1/verify', [
                'method' => 'GET',
                'path' => '/api/sikube/cpmk/55',
                'ip' => '172.16.14.185',
                'provider' => $providerId,
            ])
            ->assertOk()
            ->assertJson([
                'valid' => true,
                'name' => 'API SIKADU LOKAL',
                'provider' => $providerId,
                'rate_limit' => 6000,
                'used' => 1,
                'remaining' => 5999,
            ]);

        $this->withHeaders(['X-API-Key' => $plainKey])
            ->postJson('/api/v1/verify', [
                'method' => 'GET',
                'path' => '/api/sikube/cpmk/55',
                'provider' => 'wrong-provider-uuid',
            ])
            ->assertForbidden()
            ->assertJson(['valid' => false]);
    }
}
