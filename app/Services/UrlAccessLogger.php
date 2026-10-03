<?php

namespace App\Services;

use App\Models\ItemShort;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use Illuminate\Http\Request;

class UrlAccessLogger
{
    /**
     * Log a request that was rejected at the authentication / validation layer.
     *
     * Called from ValidateUrlToken middleware before returning a 4xx response.
     *
     * @param  'missing_token'|'invalid_token'|'expired'|'method_not_allowed'  $reason
     */
    public function logAuthFailure(
        Request $request,
        string $reason,
        int $status
    ): void {
        $shortCode = (string) $request->route('shortCode', '');

        UrlAccessLog::create([
            'item_short_id'    => null,
            'short_url'        => $shortCode,
            'sub_path'         => $this->extractSubPath($request->path(), $shortCode),
            'http_method'      => $request->method(),
            'target_url'       => null,
            'request_path'     => $request->path(),
            'query_string'     => $request->getQueryString() ?: null,
            'ip_address'       => $request->ip(),
            'user_agent'       => $request->userAgent(),
            'response_status'  => $status,
            'response_payload' => null,
            'failure_reason'   => $reason,
            'duration_ms'      => null,
            'schema_payload_id' => null,
            'accessed_at'      => now(),
        ]);
    }

    /**
     * Log a successfully forwarded gateway request.
     *
     * Captures the raw response body, resolves the matching SchemaPayload (if any),
     * and records the duration of the upstream call.
     *
     * @param  int     $startMs       Value from hrtime(true) / 1_000_000 captured before the HTTP call
     * @param  string  $responseBody  Raw body returned by the upstream server
     */
    public function logSuccess(
        Request $request,
        ItemShort $itemShort,
        string $targetUrl,
        int $responseStatus,
        int $startMs,
        string $responseBody = ''
    ): void {
        $subPath = $this->extractSubPath($request->path(), $itemShort->short_url);

        // Look up a matching SchemaPayload for this sub-path + method so the log
        // entry can be linked to the admin-curated schema (if one exists).
        $schemaPayload = SchemaPayload::where('item_short_id', $itemShort->id)
            ->where('sub_path', $subPath ?? '')
            ->where('http_method', strtoupper($request->method()))
            ->first();

        UrlAccessLog::create([
            'item_short_id'    => $itemShort->id,
            'short_url'        => $itemShort->short_url,
            'sub_path'         => $subPath,
            'http_method'      => $request->method(),
            'target_url'       => $targetUrl,
            'request_path'     => $request->path(),
            'query_string'     => $request->getQueryString() ?: null,
            'ip_address'       => $request->ip(),
            'user_agent'       => $request->userAgent(),
            'response_status'  => $responseStatus,
            'response_payload' => $responseBody ?: null,
            'failure_reason'   => null,
            'duration_ms'      => (int) (hrtime(true) / 1_000_000) - $startMs,
            'schema_payload_id' => $schemaPayload?->id,
            'accessed_at'      => now(),
        ]);
    }

    /**
     * Extract the sub-path segment that comes after the base short URL code.
     *
     * Example:
     *   path = "api/sikadu2/bla_bla_bla/detail"
     *   shortCode = "sikadu2"
     *   → "bla_bla_bla/detail"
     *
     * Returns null when no segment follows the short code.
     */
    private function extractSubPath(string $requestPath, string $shortCode): ?string
    {
        if ($shortCode === '') {
            return null;
        }

        // Find the position of the short code in the path and strip everything up to and including it
        $pattern = '#^.*?'.preg_quote($shortCode, '#').'/(.+)$#';

        if (preg_match($pattern, $requestPath, $matches)) {
            return $matches[1];
        }

        return null;
    }
}
