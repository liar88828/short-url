<?php

namespace App\Http\Middleware;

use App\Models\GlobalSetting;
use App\Models\ItemShort;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class LogApiV1Request
{
    /**
     * Log incoming API v1 requests and responses into url_access_logs.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $startMs = (int) (hrtime(true) / 1_000_000);
        $response = $next($request);

        try {
            if (! GlobalSetting::current()->is_api_v1_log_enabled) {
                return $response;
            }

            $status = $response->getStatusCode();
            $path = ltrim($request->path(), '/');
            $subPath = Str::startsWith($path, 'api/v1')
                ? trim(substr($path, strlen('api/v1')), '/')
                : trim($path, '/');

            $itemShort = ItemShort::query()->where('short_url', 'api-v1')->first();
            $schemaPayload = $itemShort !== null
                ? SchemaPayload::query()
                    ->where('item_short_id', $itemShort->id)
                    ->where('sub_path', $subPath)
                    ->where('http_method', strtoupper($request->method()))
                    ->first()
                : null;

            $content = $response->getContent();
            $responseBody = is_string($content) && $content !== '' ? $content : null;

            UrlAccessLog::query()->create([
                'short_url' => 'api-v1',
                'target_url' => $request->fullUrl(),
                'request_path' => $path,
                'query_string' => $request->getQueryString() ?: null,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'response_status' => $status,
                'response_payload' => $responseBody,
                'failure_reason' => $status >= 400 ? 'http_error_'.$status : null,
                'duration_ms' => max(0, (int) (hrtime(true) / 1_000_000) - $startMs),
                'schema_payload_id' => $schemaPayload?->id,
                'accessed_at' => now(),
            ]);
        } catch (Throwable) {
            // Never fail the API response if access logging encounters an error.
        }

        return $response;
    }
}
