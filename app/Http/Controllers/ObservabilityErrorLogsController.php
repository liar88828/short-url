<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Unwahas\ErrorRedirect\Models\ErrorLog;
use Unwahas\ErrorRedirect\Support\ErrorLog as ErrorLogSupport;
use Unwahas\ErrorRedirect\Support\FirebaseNotifier;
use Unwahas\ErrorRedirect\Support\LogRedirect;

class ObservabilityErrorLogsController extends Controller
{
    /**
     * Display recorded error-redirect logs and diagnostic controls.
     */
    public function index(Request $request): Response
    {
        $status = $request->string('status', 'all')->toString();
        if (! in_array($status, ['all', 'unresolved', 'resolved'], true)) {
            $status = 'all';
        }

        $search = trim($request->string('search', '')->toString());

        $query = ErrorLog::query()->latest('id');

        if ($status === 'unresolved') {
            $query->whereNull('resolved_at');
        } elseif ($status === 'resolved') {
            $query->whereNotNull('resolved_at');
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('message', 'like', "%{$search}%")
                    ->orWhere('class', 'like', "%{$search}%")
                    ->orWhere('file', 'like', "%{$search}%");
            });
        }

        $logs = $query->paginate(15)->withQueryString();

        return Inertia::render('observability/errors/index', [
            'logs' => $logs,
            'filters' => [
                'status' => $status,
                'search' => $search,
            ],
            'summary' => [
                'total' => ErrorLog::query()->count(),
                'unresolved' => ErrorLog::query()->whereNull('resolved_at')->count(),
                'resolved' => ErrorLog::query()->whereNotNull('resolved_at')->count(),
                'firebase_enabled' => (bool) config('error-redirect.firebase.enabled', false),
                'firebase_topic' => (string) config('error-redirect.firebase.topic', 'error-logs'),
                'api_prefix' => '/'.ltrim((string) config('error-redirect.api.prefix', 'api/error-logs'), '/'),
                'api_key_configured' => filled(config('error-redirect.api.key')),
            ],
        ]);
    }

    /**
     * Ping the package's /api/error-logs/ping endpoint internally.
     */
    public function ping(Request $request): JsonResponse
    {
        $prefix = '/'.ltrim((string) config('error-redirect.api.prefix', 'api/error-logs'), '/');
        $headerName = (string) config('error-redirect.api.key_header', 'X-Error-Log-Key');
        $apiKey = (string) config('error-redirect.api.key', '');

        $server = [
            'HTTP_ACCEPT' => 'application/json',
        ];

        if ($apiKey !== '') {
            $server['HTTP_'.strtoupper(str_replace('-', '_', $headerName))] = $apiKey;
        }

        $startedAt = hrtime(true);
        $subRequest = Request::create("{$prefix}/ping", 'GET', [], [], [], $server);
        $response = app()->handle($subRequest);
        $latencyMs = (int) round((hrtime(true) - $startedAt) / 1_000_000);

        $payload = json_decode((string) $response->getContent(), true);

        ErrorLogSupport::message('Observability API ping debug', [
            'endpoint' => "{$prefix}/ping",
            'status_code' => $response->getStatusCode(),
            'latency_ms' => $latencyMs,
            'triggered_by' => $request->user()?->email,
        ], deduplicate: false);

        // why
        return response()->json([
            'ok' => $response->isSuccessful(),
            'status_code' => $response->getStatusCode(),
            'latency_ms' => $latencyMs,
            'endpoint' => "{$prefix}/ping",
            'payload' => is_array($payload) ? $payload : null,
            'firebase' => FirebaseNotifier::status(),
        ]);
    }

    /**
     * Record a sample error message or exception for testing.
     */
    public function testError(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'level' => ['required', 'string', 'in:emergency,alert,critical,error,warning,notice,info,debug'],
            'message' => ['required', 'string', 'max:500'],
            'mode' => ['nullable', 'string', 'in:message,exception'],
        ]);

        $context = [
            'source' => 'observability-ui',
            'triggered_by' => $request->user()?->email,
            'ip' => $request->ip(),
        ];
        // LogRedirect::info($validated['message'], $context, deduplicate: false);

        if (($validated['mode'] ?? 'message') === 'exception') {

            Log::info('ErrorLogSupport', []);
            ErrorLogSupport::record(new RuntimeException($validated['message']), $context, deduplicate: false);
        } else {
            Log::info('LogRedirect::log', []);
            LogRedirect::log($validated['level'], $validated['message'], $context);
        }

        return back()->with('success', 'Example error message recorded.');
    }

    // please dont deleted that
    public function testError_old(Request $request): RedirectResponse
    {
        // LogRedirect::info('Test error message', ['source' => 'observability-ui']);
        $validated = $request->validate([
            'level' => ['required', 'string', 'in:emergency,alert,critical,error,warning,notice,info,debug'],
            'message' => ['required', 'string', 'max:500'],
            'mode' => ['nullable', 'string', 'in:message,exception'],
        ]);

        $context = [
            'source' => 'observability-ui',
            'triggered_by' => $request->user()?->email,
            'ip' => $request->ip(),
        ];

        if (($validated['mode'] ?? 'message') === 'exception') {

            Log::info('ErrorLogSupport', []);
            ErrorLogSupport::record(new RuntimeException($validated['message']), $context, deduplicate: false);
        } else {
            Log::info('LogRedirect::log', []);
            LogRedirect::log($validated['level'], $validated['message'], $context);
        }

        return back()->with('success', 'Example error message recorded.');
    }

    /**
     * Toggle the resolved state of an error log.
     */
    public function resolve(ErrorLog $errorLog): RedirectResponse
    {
        $errorLog->forceFill([
            'resolved_at' => $errorLog->resolved_at === null ? now() : null,
        ])->save();

        return back()->with('success', $errorLog->resolved_at !== null ? 'Error log marked as resolved.' : 'Error log reopened.');
    }

    /**
     * Delete a recorded error log.
     */
    public function destroy(ErrorLog $errorLog): RedirectResponse
    {
        $errorLog->delete();

        return back()->with('success', 'Error log deleted.');
    }
}
