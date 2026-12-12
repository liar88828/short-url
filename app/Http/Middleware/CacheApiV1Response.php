<?php

namespace App\Http\Middleware;

use App\Models\GlobalSetting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class CacheApiV1Response
{
    /**
     * Cache successful GET API v1 responses when global caching is enabled.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->isMethod('GET')) {
            return $next($request);
        }

        $globalSetting = GlobalSetting::current();

        $isBypassCache = $request->header('X-No-Cache') === 'true'
            || $request->header('X-Bypass-Cache') === 'true'
            || $request->query('no_cache') === '1'
            || $request->query('no_cache') === 'true';

        if (! $globalSetting->is_api_v1_cache_enabled || $isBypassCache) {
            return $next($request);
        }

        $path = ltrim($request->path(), '/');
        $subPath = Str::startsWith($path, 'api/v1')
            ? trim(substr($path, strlen('api/v1')), '/')
            : trim($path, '/');

        $cacheKey = 'api_v1_cache:GET:'.md5($subPath.'?'.(string) $request->getQueryString());

        $cached = Cache::get($cacheKey);

        if (is_array($cached)) {
            $body = (string) ($cached['body'] ?? '');
            $status = (int) ($cached['status'] ?? 200);
            $contentType = (string) ($cached['content_type'] ?? 'application/json');

            return response($body, $status, [
                'Content-Type' => $contentType,
                'X-Cache' => 'HIT',
            ]);
        }

        $response = $next($request);

        if ($response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
            $content = $response->getContent();

            if (is_string($content)) {
                $ttlSeconds = max(1, (int) ($globalSetting->api_v1_cache_ttl_seconds ?? 600));

                Cache::put($cacheKey, [
                    'body' => $content,
                    'status' => $response->getStatusCode(),
                    'content_type' => $response->headers->get('Content-Type', 'application/json'),
                ], now()->addSeconds($ttlSeconds));
            }
        }

        $response->headers->set('X-Cache', 'MISS');

        return $response;
    }
}
