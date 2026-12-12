<?php

namespace App\Http\Middleware;

use App\Services\SsoApiKeyService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifySsoApiKey
{
    public function __construct(
        public SsoApiKeyService $apiKeys,
    ) {}

    /**
     * Validate X-API-Key / Bearer key, IP allowlist, permission, and rate limit.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $plainKey = $this->extractKey($request);

        if ($plainKey === null) {
            return response()->json(['message' => 'API key is missing.'], 401);
        }

        $apiKey = $this->apiKeys->findByPlainKey($plainKey);

        if ($apiKey === null) {
            return response()->json(['message' => 'Invalid API key.'], 401);
        }

        if (! $this->apiKeys->isIpAllowed($apiKey, $request->ip())) {
            return response()->json(['message' => 'IP address is not allowed.'], 403);
        }

        $rate = $this->apiKeys->consumeRateLimit($apiKey);

        if (! $rate['allowed']) {
            return response()->json([
                'message' => 'Rate limit exceeded.',
                'retry_after' => $rate['retry_after'],
            ], 429, [
                'Retry-After' => (string) $rate['retry_after'],
                'X-RateLimit-Limit' => (string) $rate['limit'],
                'X-RateLimit-Remaining' => '0',
            ]);
        }

        if (! $this->apiKeys->hasPermission($apiKey, $request->method(), $request->getPathInfo())) {
            return response()->json(['message' => 'API key lacks permission for this resource.'], 403);
        }

        $apiKey->forceFill(['last_used_at' => now()])->saveQuietly();
        $request->attributes->set('sso_api_key', $apiKey);

        $response = $next($request);
        $response->headers->set('X-RateLimit-Limit', (string) $rate['limit']);
        $response->headers->set('X-RateLimit-Remaining', (string) $rate['remaining']);

        return $response;
    }

    protected function extractKey(Request $request): ?string
    {
        $headerKey = $request->header('X-API-Key');

        if (is_string($headerKey) && trim($headerKey) !== '') {
            return trim($headerKey);
        }

        $bearer = $request->bearerToken();

        if (is_string($bearer) && trim($bearer) !== '') {
            return trim($bearer);
        }

        return null;
    }
}
