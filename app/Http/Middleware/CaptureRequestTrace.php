<?php

namespace App\Http\Middleware;

use App\Models\GlobalSetting;
use App\Services\TraceCollector;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class CaptureRequestTrace
{
    public function __construct(
        public TraceCollector $collector,
    ) {}

    /**
     * Capture distributed request trace and spans across the full request lifecycle.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($this->shouldIgnore($request) || ! $this->isTracingEnabled()) {
            return $next($request);
        }

        $this->collector->start($request);

        try {
            $response = $next($request);
        } catch (Throwable $e) {
            $fallbackResponse = new Response('', 500);
            $this->collector->finish($request, $fallbackResponse, $e);

            throw $e;
        }

        $traceId = $this->collector->getTraceId();
        $this->collector->finish($request, $response);

        if ($traceId !== '' && ! $response->headers->has('X-Trace-Id')) {
            $response->headers->set('X-Trace-Id', $traceId);
        }

        return $response;
    }

    private function shouldIgnore(Request $request): bool
    {
        if ($request->header('X-Observability-Poll') === '1') {
            return true;
        }

        if ($request->is('observability/traces') && $request->isMethod('DELETE')) {
            return true;
        }

        $path = ltrim($request->path(), '/');

        return $path === 'up'
            || $path === 'favicon.ico'
            || str_starts_with($path, '_boost/')
            || str_starts_with($path, 'build/')
            || str_starts_with($path, 'storage/');
    }

    private function isTracingEnabled(): bool
    {
        try {
            return GlobalSetting::current()->is_observability_traces_enabled;
        } catch (Throwable) {
            return true;
        }
    }
}
