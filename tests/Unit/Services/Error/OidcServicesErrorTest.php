<?php

namespace Tests\Unit\Services\Error;

use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\Role;
use App\Models\User;
use App\Services\Oidc\IdTokenResponse;
use App\Services\Oidc\OidcKeys;
use App\Services\Oidc\UserClaims;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Passport\Passport;
use RuntimeException;
use Tests\TestCase;

class OidcServicesErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_id_token_response_nonce_cache_key_handles_empty_identifiers(): void
    {
        $response = new IdTokenResponse;
        $this->assertSame('oidc_nonce::', $response->nonceCacheKey('', ''));
    }

    public function test_oidc_keys_throws_runtime_exception_when_key_path_is_invalid(): void
    {
        $oidcKeys = new OidcKeys;
        $this->assertNotEmpty($oidcKeys->publicKey());
        $this->assertNotEmpty($oidcKeys->keyId());
        $this->assertArrayHasKey('keys', $oidcKeys->jwks());

        $originalKeysPath = Passport::$keyPath;
        $tempDir = storage_path('logs/missing-keys-'.Str::random(6));
        Passport::loadKeysFrom($tempDir);

        try {
            $this->expectException(RuntimeException::class);
            @$oidcKeys->publicKey();
        } finally {
            Passport::loadKeysFrom($originalKeysPath ?? storage_path());
        }
    }

    public function test_user_claims_returns_empty_and_excludes_unrelated_client_roles(): void
    {
        $user = User::factory()->create();
        $claims = new UserClaims;

        $this->assertSame([], $claims->roles($user, null));
        $this->assertSame([], $claims->groups($user));

        $clientA = OAuthClient::create([
            'name' => 'Client A',
            'redirect_uris' => ['http://a.test/cb'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);
        $clientB = OAuthClient::create([
            'name' => 'Client B',
            'redirect_uris' => ['http://b.test/cb'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);

        $otherRole = Role::factory()->create([
            'oauth_client_id' => (string) $clientB->getKey(),
            'slug' => 'client-b-only',
        ]);
        $group = Group::factory()->create(['slug' => 'isolated-group']);
        $user->roles()->attach($otherRole->id);
        $user->groups()->attach($group->id, ['uuid' => Str::uuid7()->toString()]);

        $this->assertSame([], $claims->roles($user, (string) $clientA->getKey()));
        $this->assertSame(['isolated-group'], $claims->groups($user));
    }
}
