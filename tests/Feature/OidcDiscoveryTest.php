<?php

namespace Tests\Feature;

use Tests\TestCase;

class OidcDiscoveryTest extends TestCase
{
    public function test_discovery_document_is_served(): void
    {
        $this->getJson('/.well-known/openid-configuration')
            ->assertOk()
            ->assertJsonPath('authorization_endpoint', url('/oauth/authorize'))
            ->assertJsonPath('token_endpoint', url('/oauth/token'))
            ->assertJsonPath('userinfo_endpoint', url('/oauth/userinfo'))
            ->assertJsonPath('issuer', rtrim(url('/'), '/'));
    }

    public function test_jwks_document_exposes_signing_key(): void
    {
        $this->getJson('/.well-known/jwks.json')
            ->assertOk()
            ->assertJsonPath('keys.0.kty', 'RSA')
            ->assertJsonPath('keys.0.alg', 'RS256')
            ->assertJsonStructure(['keys' => [['kid', 'n', 'e']]]);
    }
}
