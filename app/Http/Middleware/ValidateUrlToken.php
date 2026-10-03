<?php

namespace App\Http\Middleware;

use App\Models\ItemShort;
use App\Services\UrlAccessLogger;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ValidateUrlToken
{
    public function __construct(private readonly UrlAccessLogger $logger) {}

    /**
     * Handle an incoming request.
     *
     * Validates the Bearer short_token against the short_url in the route and permitted HTTP methods.
     * If valid, attaches the resolved ItemShort and MasterUrl to the request.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $shortCode = $request->route('shortCode');
        $bearerToken = $request->bearerToken();

        if (! $bearerToken || ! $shortCode) {
            $this->logger->logAuthFailure($request, 'missing_token', 401);

            return response()->json([
                'message' => 'Unauthorized. Missing token or short code.',
            ], 401);
        }

        $itemShort = ItemShort::with('masterUrl')
            ->where('short_url', $shortCode)
            ->where('short_token', $bearerToken)
            ->first();

        if (! $itemShort || ! $itemShort->masterUrl) {
            $this->logger->logAuthFailure($request, 'invalid_token', 401);

            return response()->json([
                'message' => 'Unauthorized. Invalid token or short code.',
            ], 401);
        }

        if ($itemShort->isExpired()) {
            $this->logger->logAuthFailure($request, 'expired', 401);

            return response()->json([
                'message' => 'Unauthorized. This short URL has expired.',
            ], 401);
        }

        if (! $itemShort->isMethodAllowed($request->method())) {
            $this->logger->logAuthFailure($request, 'method_not_allowed', 405);

            return response()->json([
                'message' => "Method {$request->method()} is not allowed for this short URL.",
                'allowed_methods' => $itemShort->allow_method,
            ], 405);
        }

        $subPath = (string) $request->route('subPath', '');
        if (! $itemShort->isEndpointAllowed($subPath)) {
            $this->logger->logAuthFailure($request, 'endpoint_not_allowed', 403);

            return response()->json([
                'message' => "Endpoint '/{$subPath}' is not allowed for this short URL.",
                'allowed_endpoints' => $itemShort->allow_endpoints,
            ], 403);
        }

        $request->attributes->set('item_short', $itemShort);
        $request->attributes->set('master_url', $itemShort->masterUrl);

        return $next($request);
    }
}
