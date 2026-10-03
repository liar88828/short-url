<?php

namespace App\Http\Controllers;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Services\DynamicMockGeneratorService;
use App\Services\UrlAccessLogger;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpFoundation\Response;

class GatewayController extends Controller
{
    /**
     * Request headers never forwarded upstream (hop-by-hop, browser-specific,
     * and headers we set ourselves: authorization, accept).
     */
    private const EXCLUDED_REQUEST_HEADERS = [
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

    /** Response headers never returned to the caller. */
    private const EXCLUDED_RESPONSE_HEADERS = [
        'transfer-encoding',
        'content-encoding',
        'content-length',
        'connection',
    ];

    public function __construct(
        private readonly UrlAccessLogger $logger,
        private readonly DynamicMockGeneratorService $mockGenerator,
    ) {}

    /**
     * Forward the incoming request to the target destination (MasterUrl original_url).
     *
     * - Serves a validated mock response if one exists for this subPath and method.
     * - Otherwise replaces Authorization with original_token from the MasterUrl record.
     * - Preserves HTTP method, sub-path, query string, and request body.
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

        // Normalize sub-path and detect explicit fake/mock request
        $rawSubPath = ltrim($subPath, '/');
        $cleanSubPath = explode('?', $rawSubPath)[0];
        $cleanSubPath = trim($cleanSubPath, '/');

        $isExplicitFake = $request->has('fake')
            || $request->has('mock')
            || $request->header('X-Fake') === 'true'
            || $request->header('X-Mock') === 'true'
            || str_starts_with($cleanSubPath, 'fake/')
            || str_ends_with($cleanSubPath, '/fake')
            || $cleanSubPath === 'fake'
            || str_contains($rawSubPath, 'fake');

        $baseSubPath = $cleanSubPath;
        if ($cleanSubPath === 'fake') {
            $baseSubPath = '';
        } elseif (str_starts_with($cleanSubPath, 'fake/')) {
            $baseSubPath = substr($cleanSubPath, 5);
        } elseif (str_ends_with($cleanSubPath, '/fake')) {
            $baseSubPath = substr($cleanSubPath, 0, -5);
        }

        // Find matching schema payload for this endpoint
        $schemaPayload = SchemaPayload::where('item_short_id', $itemShort->id)
            ->where('http_method', $method)
            ->where(function ($query) use ($cleanSubPath, $baseSubPath) {
                $query->where('sub_path', $cleanSubPath)
                    ->orWhere('sub_path', $baseSubPath);
            })
            ->first();

        if (! $schemaPayload) {
            $schemaPayload = SchemaPayload::where('item_short_id', $itemShort->id)
                ->where(function ($query) use ($cleanSubPath, $baseSubPath) {
                    $query->where('sub_path', $cleanSubPath)
                        ->orWhere('sub_path', $baseSubPath);
                })
                ->first();
        }

        $isBypassCache = $request->header('X-No-Cache') === 'true'
            || $request->header('X-Bypass-Cache') === 'true'
            || $request->query('no_cache') === '1'
            || $request->query('no_cache') === 'true';

        $isCacheEnabled = ! $isBypassCache && (bool) ($schemaPayload?->is_cache && in_array($method, ['GET', 'HEAD'], true));
        $cacheKey = $isCacheEnabled
            ? "gateway_cache:{$itemShort->id}:{$method}:".md5($cleanSubPath.'?'.(string) $request->getQueryString().($request->header('X-Use-Faker') === 'true' ? ':faker' : ''))
            : null;

        if ($isCacheEnabled && $cacheKey && Cache::has($cacheKey)) {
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

        if ($schemaPayload && ($schemaPayload->isMockReady() || ($isExplicitFake && $schemaPayload->mock_response !== null))) {
            $mockStatus = $schemaPayload->mock_status_code ?: 200;

            // Check if dynamic Faker generation is requested
            $isFakerMode = (bool) $schemaPayload->use_faker
                || ! empty($schemaPayload->mock_faker)
                || $request->header('X-Use-Faker') === 'true'
                || $request->query('use_faker') === '1'
                || $request->query('use_faker') === 'true';

            if ($isFakerMode) {
                // Generate completely random and dynamic data on every request
                $dynamicData = $this->mockGenerator->generate($schemaPayload);
                $mockBody = json_encode($dynamicData, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
                $mockType = 'faker';
            } else {
                // Static mock response
                $mockBody = is_array($schemaPayload->mock_response)
                    ? json_encode($schemaPayload->mock_response, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)
                    : (string) ($schemaPayload->mock_response ?? '');
                $mockType = 'static';
            }

            if ($isCacheEnabled && $cacheKey && $mockStatus >= 200 && $mockStatus < 300) {
                Cache::put($cacheKey, [
                    'body' => $mockBody,
                    'status' => $mockStatus,
                    'headers' => ['Content-Type' => 'application/json'],
                ], now()->addMinutes(10));
            }

            $this->logger->logSuccess($request, $itemShort, $targetUrl, $mockStatus, $startMs, $mockBody);

            $resp = response($mockBody, $mockStatus)
                ->header('Content-Type', 'application/json')
                ->header('X-Mock-Response', 'true')
                ->header('X-Mock-Type', $mockType);

            if ($isCacheEnabled) {
                $resp->header('X-Gateway-Cache', 'MISS');
            }

            return $resp;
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

            $responseHeaders = collect($response->headers())
                ->except(self::EXCLUDED_RESPONSE_HEADERS)
                ->map(fn (array $values) => $values[0])
                ->all();

            if ($isCacheEnabled && $cacheKey && $response->successful()) {
                Cache::put($cacheKey, [
                    'body' => $response->body(),
                    'status' => $response->status(),
                    'headers' => $responseHeaders,
                ], now()->addMinutes(10));
            }

            $this->logger->logSuccess($request, $itemShort, $targetUrl, $response->status(), $startMs, $response->body());

            $resp = response($response->body(), $response->status())
                ->withHeaders($responseHeaders);

            if ($isCacheEnabled) {
                $resp->header('X-Gateway-Cache', 'MISS');
            }

            return $resp;
        } catch (ConnectionException $e) {
            $this->logger->logSuccess($request, $itemShort, $targetUrl, 502, $startMs);

            return response()->json([
                'message' => 'Gateway error: Could not reach the target server.',
                'error' => $e->getMessage(),
            ], 502);
        }
    }

    /**
     * original_url + optional sub-path + query string.
     */
    private function buildTargetUrl(MasterUrl $masterUrl, string $subPath, Request $request): string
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
     * Incoming header keys are lowercase, so both are excluded first to avoid duplicates.
     *
     * @return array<string, string>
     */
    private function buildUpstreamHeaders(Request $request, MasterUrl $masterUrl): array
    {
        $headers = collect($request->headers->all())
            ->except(self::EXCLUDED_REQUEST_HEADERS)
            ->map(fn (array $values) => $values[0])
            ->all();

        $accept = $request->header('Accept');

        $headers['Authorization'] = 'Bearer '.$masterUrl->original_token;
        $headers['Accept'] = (! $accept || $accept === '*/*') ? 'application/json' : $accept;

        return $headers;
    }
}
