<?php

namespace App\Http\Middleware;

use App\Models\GlobalSetting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class BlockApiV1OnErrors
{
    /**
     * Block subsequent requests to an API v1 URL after configured 4xx or 5xx error threshold.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $settings = GlobalSetting::current();

        if (! $settings->is_api_v1_block_enabled) {
            return $next($request);
        }

        $baseKey = $this->resolveBaseKey($request);
        $blockKey = 'api_v1_blocked:'.$baseKey;
        $blockedUntil = Cache::get($blockKey);

        if (is_string($blockedUntil) && $blockedUntil !== '') {
            return response()->json([
                'message' => 'This URL is temporarily blocked due to a previous 4xx/5xx error.',
                'blocked_until' => $blockedUntil,
            ], 403);
        }

        $response = $next($request);

        if ($response->getStatusCode() >= 400) {
            $maxErrors = max(1, (int) ($settings->api_v1_block_max_errors ?? 1));
            $durationSeconds = max(1, (int) ($settings->api_v1_block_duration_seconds ?? 300));
            $countKey = 'api_v1_error_count:'.$baseKey;

            $errors = (int) Cache::get($countKey, 0) + 1;

            if ($errors >= $maxErrors) {
                $until = now()->addSeconds($durationSeconds);
                Cache::put($blockKey, $until->toIso8601String(), $until);
                Cache::forget($countKey);
            } else {
                Cache::put($countKey, $errors, now()->addSeconds($durationSeconds));
            }
        }

        return $response;
    }

    protected function resolveBaseKey(Request $request): string
    {
        $ip = $request->ip() ?? 'unknown';
        $path = ltrim($request->path(), '/');

        return md5($ip.'|'.strtoupper($request->method()).'|'.$path);
    }
}
