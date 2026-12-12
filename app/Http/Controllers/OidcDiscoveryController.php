<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

class OidcDiscoveryController extends Controller
{
    /**
     * Return the OpenID Connect discovery document for this SSO provider.
     */
    public function __invoke(): JsonResponse
    {
        $issuer = rtrim(url('/'), '/');

        return response()->json([
            'issuer' => $issuer,
            'authorization_endpoint' => $issuer.'/oauth/authorize',
            'token_endpoint' => $issuer.'/oauth/token',
            'userinfo_endpoint' => $issuer.'/oauth/userinfo',
            'end_session_endpoint' => $issuer.'/logout',
            'jwks_uri' => $issuer.'/.well-known/jwks.json',
            'id_token_signing_alg_values_supported' => ['RS256'],
            'response_types_supported' => ['code'],
            'grant_types_supported' => ['authorization_code', 'refresh_token'],
            'subject_types_supported' => ['public'],
            'scopes_supported' => ['openid', 'offline_access', 'roles', 'groups', 'profile', 'email'],
            'token_endpoint_auth_methods_supported' => ['client_secret_post', 'client_secret_basic'],
            'code_challenge_methods_supported' => ['S256', 'plain'],
            'claims_supported' => ['sub', 'name', 'email', 'roles', 'groups'],
        ]);
    }
}
