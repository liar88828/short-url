<?php

namespace Tests\Unit\Services;

use App\Services\Oidc\IdTokenResponse;
use App\Services\Oidc\OidcKeys;
use Tests\TestCase;

class OidcServicesTest extends TestCase
{
    public function test_id_token_response_nonce_cache_key_format(): void
    {
        $response = new IdTokenResponse;
        $key = $response->nonceCacheKey('42', 'client-uuid');

        $this->assertSame('oidc_nonce:42:client-uuid', $key);
    }

    public function test_oidc_keys_exposes_public_key_key_id_and_jwks(): void
    {
        $oidcKeys = new OidcKeys;

        $publicKey = $oidcKeys->publicKey();
        $keyId = $oidcKeys->keyId();
        $jwks = $oidcKeys->jwks();

        $this->assertStringContainsString('BEGIN PUBLIC KEY', $publicKey);
        $this->assertSame(16, strlen($keyId));
        $this->assertSame(substr(hash('sha256', $publicKey), 0, 16), $keyId);
        $this->assertCount(1, $jwks['keys']);
        $this->assertSame('RSA', $jwks['keys'][0]['kty']);
        $this->assertSame('RS256', $jwks['keys'][0]['alg']);
        $this->assertSame($keyId, $jwks['keys'][0]['kid']);
        $this->assertNotEmpty($jwks['keys'][0]['n']);
        $this->assertNotEmpty($jwks['keys'][0]['e']);
    }
}
