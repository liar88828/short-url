<?php

namespace App\Http\Middleware;

use App\Services\Oidc\IdTokenResponse;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class CaptureOidcNonce
{
    /**
     * Remember the OpenID Connect nonce of an authorization request for the id_token.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $nonce = $request->query('nonce');
        $clientId = $request->query('client_id');

        if (
            $user !== null
            && $request->isMethod('GET')
            && $request->is('oauth/authorize')
            && is_string($nonce) && $nonce !== ''
            && is_string($clientId) && $clientId !== ''
        ) {
            Cache::put(
                IdTokenResponse::nonceCacheKey((string) $user->getAuthIdentifier(), $clientId),
                $nonce,
                now()->addMinutes(10),
            );
        }

        return $next($request);
    }
}
