<?php

namespace App\Services;

use App\Models\SsoApiKey;
use Illuminate\Support\Facades\RateLimiter;
use Symfony\Component\HttpFoundation\IpUtils;

class SsoApiKeyService
{
    /**
     * Find an API key record by its plain-text secret.
     */
    public function findByPlainKey(string $plainKey): ?SsoApiKey
    {
        $trimmed = trim($plainKey);

        if ($trimmed === '') {
            return null;
        }

        return SsoApiKey::query()
            ->where('key_hash', SsoApiKey::hashKey($trimmed))
            ->first();
    }

    /**
     * Determine whether the given client IP is permitted by the API key's CIDR/IP allowlist.
     */
    public function isIpAllowed(SsoApiKey $apiKey, ?string $ip): bool
    {
        $allowedIps = $apiKey->allowed_ips;

        if ($allowedIps === []) {
            return false;
        }

        if (in_array('0.0.0.0/0', $allowedIps, true) || in_array('::/0', $allowedIps, true)) {
            return true;
        }

        if ($ip === null || trim($ip) === '') {
            return false;
        }

        return IpUtils::checkIp($ip, $allowedIps);
    }

    /**
     * Determine whether the API key grants permission for the given HTTP method and path.
     */
    public function hasPermission(SsoApiKey $apiKey, string $method, string $path): bool
    {
        $normalizedMethod = strtoupper(trim($method));
        $normalizedPath = '/'.ltrim(trim($path), '/');

        foreach ($apiKey->permissions as $permission) {
            if (! str_contains($permission, ':')) {
                continue;
            }

            [$permMethod, $permPath] = explode(':', $permission, 2);
            $permMethod = strtoupper(trim($permMethod));
            $permPath = '/'.ltrim(trim($permPath), '/');

            if ($permMethod !== '*' && $permMethod !== 'ANY' && $permMethod !== $normalizedMethod) {
                continue;
            }

            if ($this->pathMatchesPattern($normalizedPath, $permPath)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Get the current per-minute request count for an API key.
     */
    public function currentUsage(SsoApiKey $apiKey): int
    {
        return (int) RateLimiter::attempts($this->rateLimitKey($apiKey));
    }

    /**
     * Attempt to consume one rate-limit slot for the given API key.
     *
     * @return array{allowed: bool, used: int, limit: int, remaining: int, retry_after: int}
     */
    public function consumeRateLimit(SsoApiKey $apiKey): array
    {
        $limiterKey = $this->rateLimitKey($apiKey);
        $limit = max(1, $apiKey->rate_limit);

        if (RateLimiter::tooManyAttempts($limiterKey, $limit)) {
            return [
                'allowed' => false,
                'used' => (int) RateLimiter::attempts($limiterKey),
                'limit' => $limit,
                'remaining' => 0,
                'retry_after' => max(1, (int) RateLimiter::availableIn($limiterKey)),
            ];
        }

        RateLimiter::hit($limiterKey, 60);
        $used = (int) RateLimiter::attempts($limiterKey);

        return [
            'allowed' => true,
            'used' => $used,
            'limit' => $limit,
            'remaining' => max(0, $limit - $used),
            'retry_after' => 0,
        ];
    }

    /**
     * Split newline- or comma-separated entries into a clean unique list.
     *
     * @return array<int, string>
     */
    public function parseLines(string $raw): array
    {
        $lines = preg_split('/\r?\n/', $raw) ?: [];
        $parsed = [];

        foreach ($lines as $line) {
            $trimmed = trim($line);

            if ($trimmed !== '' && ! in_array($trimmed, $parsed, true)) {
                $parsed[] = $trimmed;
            }
        }

        return $parsed;
    }

    /**
     * Match a concrete request path against a route pattern containing {param} or * placeholders.
     */
    protected function pathMatchesPattern(string $path, string $pattern): bool
    {
        if ($pattern === $path || $pattern === '/*') {
            return true;
        }

        $segments = explode('/', ltrim($pattern, '/'));
        $regexParts = [];

        foreach ($segments as $segment) {
            if ($segment === '*') {
                $regexParts[] = '[^/]+';
            } elseif ($segment === '**') {
                $regexParts[] = '.*';
            } elseif (preg_match('/^\{[^}]+\}$/', $segment) === 1) {
                $regexParts[] = '[^/]+';
            } else {
                $regexParts[] = preg_quote($segment, '#');
            }
        }

        $regex = '#^/'.implode('/', $regexParts).'$#';

        return preg_match($regex, $path) === 1;
    }

    protected function rateLimitKey(SsoApiKey $apiKey): string
    {
        return 'sso-api-key:'.$apiKey->id;
    }
}
