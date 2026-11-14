<?php

namespace App\Services;

use App\Models\GlobalSetting;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class GatewayService
{
    /**
     * Request headers never forwarded upstream (hop-by-hop, browser-specific,
     * and headers we set ourselves: authorization, accept).
     */
    public const EXCLUDED_REQUEST_HEADERS = [
        'host',
        'content-length',
        'transfer-encoding',
        'connection',
        'cookie',
        'origin',
        'referer',
        'authorization',
        'accept',
        'accept-encoding',
        'x-forwarded-for',
        'x-forwarded-host',
        'x-forwarded-port',
        'x-forwarded-proto',
        'x-forwarded-server',
        'x-real-ip',
        'sec-ch-ua',
        'sec-ch-ua-mobile',
        'sec-ch-ua-platform',
        'sec-fetch-dest',
        'sec-fetch-mode',
        'sec-fetch-site',
        'sec-fetch-user',
        'upgrade-insecure-requests',
    ];

    /**
     * Response headers never returned to the caller.
     */
    public const EXCLUDED_RESPONSE_HEADERS = [
        'transfer-encoding',
        'content-encoding',
        'content-length',
        'connection',
        'keep-alive',
    ];

    public function __construct(
        public UrlAccessLogger $logger,
    ) {}

    /**
     * Forward the incoming request to the target destination (MasterUrl original_url).
     *
     * - Replaces Authorization with original_token from the MasterUrl record.
     * - Preserves HTTP method, sub-path, query string, and request body.
     * - Serves cached responses when caching is enabled on the matching SchemaPayload.
     * - Logs every request (success or upstream error) to url_access_logs.
     */
    public function forward(Request $request, string $shortCode, string $subPath = ''): Response
    {
        /** @var MasterUrl $masterUrl */
        $masterUrl = $request->attributes->get('master_url');

        /** @var ItemShort $itemShort */
        $itemShort = $request->attributes->get('item_short');

        $method = strtoupper($request->method());
        $targetUrl = $this->buildTargetUrl($masterUrl, $subPath, $request);

        // Start time for duration logging (milliseconds)
        $startMs = (int) (hrtime(true) / 1_000_000);

        // Normalize sub-path
        $rawSubPath = ltrim($subPath, '/');
        $cleanSubPath = explode('?', $rawSubPath)[0];
        $cleanSubPath = trim($cleanSubPath, '/');

        $globalSetting = GlobalSetting::current();

        $isBypassCache = $request->header('X-No-Cache') === 'true'
            || $request->header('X-Bypass-Cache') === 'true'
            || $request->query('no_cache') === '1'
            || $request->query('no_cache') === 'true';

        $isCacheEnabled = $globalSetting->is_cache_enabled && ! $isBypassCache;
        $cacheKey = $isCacheEnabled
            ? "gateway_cache:{$itemShort->id}:{$method}:".md5($cleanSubPath.'?'.(string) $request->getQueryString().'|'.$request->getContent())
            : null;

        if ($isCacheEnabled && $cacheKey) {
            $cached = Cache::get($cacheKey);
            if (is_array($cached)) {
                $cachedBody = (string) ($cached['body'] ?? '');
                $cachedStatus = (int) ($cached['status'] ?? 200);
                $cachedHeaders = (array) ($cached['headers'] ?? ['Content-Type' => 'application/json']);

                $this->logger->logSuccess($request, $itemShort, $targetUrl, $cachedStatus, $startMs, $cachedBody);

                return response($cachedBody, $cachedStatus)
                    ->withHeaders($cachedHeaders)
                    ->header('X-Gateway-Cache', 'HIT');
            }
        }

        try {
            $pendingRequest = Http::withoutVerifying()
                ->withHeaders($this->buildUpstreamHeaders($request, $masterUrl));

            if (! in_array($method, ['GET', 'HEAD'], true) && $request->getContent() !== '') {
                $pendingRequest = $pendingRequest->withBody(
                    $request->getContent(),
                    $request->header('Content-Type', 'application/json')
                );
            }

            $response = $pendingRequest->send($method, $targetUrl);

            $handlerStats = $response->handlerStats();
            $redirectCount = (int) ($handlerStats['redirect_count'] ?? 0);
            $effectiveUrl = (string) ($response->effectiveUri() ?? $targetUrl);

            if ($response->redirect() || $redirectCount > 0 || $effectiveUrl !== $targetUrl) {
                Log::info('Gateway upstream redirect', [
                    'short_code' => $shortCode,
                    'item_short_id' => $itemShort->id,
                    'method' => $method,
                    'target_url' => $targetUrl,
                    'effective_url' => $effectiveUrl,
                    'status' => $response->status(),
                    'location' => $response->header('Location') ?: null,
                    'redirect_count' => $redirectCount,
                ]);
            }

            if ($response->failed()) {
                Log::warning('Gateway upstream error response', [
                    'short_code' => $shortCode,
                    'item_short_id' => $itemShort->id,
                    'method' => $method,
                    'target_url' => $targetUrl,
                    'effective_url' => $effectiveUrl,
                    'status' => $response->status(),
                    'body_preview' => mb_substr($response->body(), 0, 500),
                ]);
            }

            $responseHeaders = collect($response->headers())
                ->reject(fn (array $values, string $name): bool => in_array(strtolower($name), self::EXCLUDED_RESPONSE_HEADERS, true))
                ->map(fn (array $values): string => $values[0])
                ->all();

            if ($isCacheEnabled && $cacheKey && $response->successful()) {
                $ttlSeconds = max(1, (int) ($globalSetting->cache_ttl_seconds ?? 600));

                Cache::put($cacheKey, [
                    'body' => $response->body(),
                    'status' => $response->status(),
                    'headers' => $responseHeaders,
                ], now()->addSeconds($ttlSeconds));
            }

            $this->logger->logSuccess($request, $itemShort, $targetUrl, $response->status(), $startMs, $response->body());

            $resp = response($response->body(), $response->status())
                ->withHeaders($responseHeaders);

            if ($isCacheEnabled) {
                $resp->header('X-Gateway-Cache', 'MISS');
            }

            return $resp;
        } catch (ConnectionException $e) {
            Log::error('Gateway connection failed', [
                'short_code' => $shortCode,
                'item_short_id' => $itemShort->id,
                'method' => $method,
                'target_url' => $targetUrl,
                'error' => $e->getMessage(),
            ]);

            $this->logger->logSuccess($request, $itemShort, $targetUrl, 502, $startMs);

            return response()->json([
                'message' => 'Gateway error: Could not reach the target server.',
                'error' => $e->getMessage(),
            ], 502);
        } catch (Throwable $e) {
            Log::error('Gateway unexpected error', [
                'short_code' => $shortCode,
                'item_short_id' => $itemShort->id,
                'method' => $method,
                'target_url' => $targetUrl,
                'exception' => $e::class,
                'error' => $e->getMessage(),
            ]);

            $this->logger->logSuccess($request, $itemShort, $targetUrl, 500, $startMs);

            return response()->json([
                'message' => 'Gateway error: An unexpected error occurred.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Build target upstream URL: original_url + optional sub-path + query string.
     */
    public function buildTargetUrl(MasterUrl $masterUrl, string $subPath, Request $request): string
    {
        $targetUrl = rtrim($masterUrl->original_url, '/');

        if ($subPath !== '') {
            $targetUrl .= '/'.ltrim($subPath, '/');
        }

        if ($request->getQueryString()) {
            $targetUrl .= '?'.$request->getQueryString();
        }

        return $targetUrl;
    }

    /**
     * Forwardable headers with Authorization/Accept set exactly once.
     *
     * @return array<string, string>
     */
    public function buildUpstreamHeaders(Request $request, MasterUrl $masterUrl): array
    {
        $headers = collect($request->headers->all())
            ->reject(fn (array $values, string $name): bool => in_array(strtolower($name), self::EXCLUDED_REQUEST_HEADERS, true))
            ->map(fn (array $values): string => $values[0])
            ->all();

        $accept = $request->header('Accept');

        $headers['Authorization'] = 'Bearer '.$masterUrl->original_token;
        $headers['Accept'] = (! $accept || $accept === '*/*') ? 'application/json' : $accept;

        return $headers;
    }
}
