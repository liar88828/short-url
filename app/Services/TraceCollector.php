<?php

namespace App\Services;

use App\Models\GlobalSetting;
use App\Models\RequestTrace;
use App\Models\TraceSpan;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class TraceCollector
{
    private bool $active = false;

    private bool $persisting = false;

    private string $traceId = '';

    private string $rootSpanId = '';

    private string $controllerSpanId = '';

    private int $startNs = 0;

    private Carbon $startedAt;

    /** @var list<array{span_id: string, parent_span_id: ?string, component: string, operation: string, status: string, start_offset_ms: float, duration_ms: float, metadata: array<string, mixed>|null}> */
    private array $spans = [];

    /** @var array<string, float> */
    private array $pendingHttpStarts = [];

    private int $sqlCount = 0;

    private float $sqlDurationMs = 0.0;

    private int $httpClientCount = 0;

    private float $slowQueryThresholdMs = 100.0;

    private int $retentionLimit = 2500;

    public function start(Request $request): void
    {
        $this->active = true;
        $this->persisting = false;
        $this->spans = [];
        $this->pendingHttpStarts = [];
        $this->sqlCount = 0;
        $this->sqlDurationMs = 0.0;
        $this->httpClientCount = 0;

        try {
            $settings = GlobalSetting::current();
            $this->slowQueryThresholdMs = (float) max(1, $settings->observability_slow_query_ms);
            $this->retentionLimit = max(100, $settings->observability_trace_retention_limit);
        } catch (Throwable) {
            $this->slowQueryThresholdMs = 100.0;
            $this->retentionLimit = 2500;
        }

        $incomingTraceId = $request->header('X-Trace-Id');
        $this->traceId = is_string($incomingTraceId) && $incomingTraceId !== ''
            ? substr(preg_replace('/[^a-zA-Z0-9_-]/', '', $incomingTraceId) ?: '', 0, 64)
            : str_replace('-', '', (string) Str::uuid());

        if ($this->traceId === '') {
            $this->traceId = str_replace('-', '', (string) Str::uuid());
        }

        $this->rootSpanId = bin2hex(random_bytes(8));
        $this->controllerSpanId = bin2hex(random_bytes(8));
        $this->startNs = hrtime(true);
        $this->startedAt = Carbon::now();
    }

    public function getTraceId(): string
    {
        return $this->traceId;
    }

    public function isActive(): bool
    {
        return $this->active && ! $this->persisting;
    }

    public function recordDbQuery(string $sql, float $timeMs, string $connectionName): void
    {
        if (! $this->isActive()) {
            return;
        }

        // Ignore trace persistence or schema introspection noise
        if (str_contains($sql, 'request_traces') || str_contains($sql, 'trace_spans') || str_contains($sql, 'system_metric_snapshots')) {
            return;
        }

        $nowOffsetMs = max(0.0, (hrtime(true) - $this->startNs) / 1_000_000);
        $startOffsetMs = max(0.0, round($nowOffsetMs - $timeMs, 3));

        $this->sqlCount++;
        $this->sqlDurationMs += $timeMs;

        // Avoid huge span payloads on bulk seeders by capping DB spans per trace at 80
        if (count($this->spans) >= 120) {
            return;
        }

        $cleanSql = preg_replace('/\s+/', ' ', trim($sql)) ?? trim($sql);
        $operation = Str::limit($cleanSql, 120);

        $isSlow = $timeMs >= $this->slowQueryThresholdMs;

        $this->spans[] = [
            'span_id' => bin2hex(random_bytes(8)),
            'parent_span_id' => $this->controllerSpanId,
            'component' => 'db.query',
            'operation' => $operation,
            'status' => $isSlow ? 'warning' : 'ok',
            'start_offset_ms' => $startOffsetMs,
            'duration_ms' => round($timeMs, 3),
            'metadata' => [
                'connection' => $connectionName,
                'sql' => Str::limit($cleanSql, 1000),
                'slow' => $isSlow,
            ],
        ];
    }

    public function startHttpClient(string $key, string $method, string $url): void
    {
        if (! $this->isActive()) {
            return;
        }

        $this->pendingHttpStarts[$key] = max(0.0, (hrtime(true) - $this->startNs) / 1_000_000);
    }

    public function finishHttpClient(string $key, string $method, string $url, ?int $statusCode, ?string $error = null): void
    {
        if (! $this->isActive()) {
            return;
        }

        $endOffsetMs = max(0.0, (hrtime(true) - $this->startNs) / 1_000_000);
        $startOffsetMs = $this->pendingHttpStarts[$key] ?? $endOffsetMs;
        unset($this->pendingHttpStarts[$key]);

        $durationMs = max(0.0, round($endOffsetMs - $startOffsetMs, 3));
        $this->httpClientCount++;

        $parsed = parse_url($url);
        $hostPath = ($parsed['host'] ?? 'upstream').($parsed['path'] ?? '');
        $isError = $error !== null || ($statusCode !== null && $statusCode >= 400);

        $this->spans[] = [
            'span_id' => bin2hex(random_bytes(8)),
            'parent_span_id' => $this->controllerSpanId,
            'component' => 'http.client',
            'operation' => strtoupper($method).' '.Str::limit($hostPath, 100),
            'status' => $isError ? 'error' : 'ok',
            'start_offset_ms' => round($startOffsetMs, 3),
            'duration_ms' => $durationMs,
            'metadata' => [
                'url' => Str::limit($url, 500),
                'method' => strtoupper($method),
                'status_code' => $statusCode,
                'error' => $error,
            ],
        ];
    }

    public function addSpan(
        string $component,
        string $operation,
        float $startOffsetMs,
        float $durationMs,
        string $status = 'ok',
        ?array $metadata = null,
        ?string $parentSpanId = null,
    ): void {
        if (! $this->isActive()) {
            return;
        }

        $this->spans[] = [
            'span_id' => bin2hex(random_bytes(8)),
            'parent_span_id' => $parentSpanId ?? $this->rootSpanId,
            'component' => $component,
            'operation' => Str::limit($operation, 255),
            'status' => $status,
            'start_offset_ms' => max(0.0, round($startOffsetMs, 3)),
            'duration_ms' => max(0.0, round($durationMs, 3)),
            'metadata' => $metadata,
        ];
    }

    public function finish(Request $request, Response $response, ?Throwable $exception = null): void
    {
        if (! $this->active) {
            return;
        }

        $totalDurationMs = max(0.1, (hrtime(true) - $this->startNs) / 1_000_000);
        $roundedDuration = max(1, (int) round($totalDurationMs));
        $statusCode = $response->getStatusCode();
        $isError = $exception !== null || $statusCode >= 400;

        $this->active = false;
        $this->persisting = true;

        try {
            if (! Schema::hasTable('request_traces')) {
                return;
            }

            $route = $request->route();
            $routeName = $route?->getName();
            $actionName = $route?->getActionName();
            $path = '/'.ltrim($request->path(), '/');
            $serviceName = $this->resolveServiceName($request, $routeName);

            $trace = RequestTrace::query()->create([
                'trace_id' => $this->traceId,
                'method' => strtoupper($request->method()),
                'path' => Str::limit($path, 500, ''),
                'route_name' => $routeName ? Str::limit($routeName, 191, '') : null,
                'service_name' => $serviceName,
                'status_code' => $statusCode,
                'duration_ms' => $roundedDuration,
                'memory_peak_kb' => (int) round(memory_get_peak_usage(true) / 1024),
                'sql_count' => $this->sqlCount,
                'sql_duration_ms' => round($this->sqlDurationMs, 3),
                'http_client_count' => $this->httpClientCount,
                'ip_address' => $request->ip(),
                'user_id' => $request->user()?->getAuthIdentifier(),
                'user_agent' => $request->userAgent() ? Str::limit((string) $request->userAgent(), 500, '') : null,
                'is_error' => $isError,
                'error_message' => $exception?->getMessage() ?: ($statusCode >= 400 ? "HTTP {$statusCode}" : null),
                'started_at' => $this->startedAt,
            ]);

            $controllerLabel = is_string($actionName) && $actionName !== 'Closure'
                ? class_basename(explode('@', $actionName)[0]).(str_contains($actionName, '@') ? '@'.explode('@', $actionName)[1] : '')
                : ($routeName ?: strtoupper($request->method()).' '.$path);

            $allSpans = [
                [
                    'request_trace_id' => $trace->id,
                    'span_id' => $this->rootSpanId,
                    'parent_span_id' => null,
                    'component' => 'http.server',
                    'operation' => strtoupper($request->method()).' '.Str::limit($path, 120),
                    'status' => $isError ? 'error' : 'ok',
                    'start_offset_ms' => 0.0,
                    'duration_ms' => round($totalDurationMs, 3),
                    'metadata' => json_encode([
                        'route' => $routeName,
                        'service' => $serviceName,
                        'status_code' => $statusCode,
                        'cache' => $response->headers->get('X-Gateway-Cache') ?? $response->headers->get('X-API-Cache'),
                    ]),
                ],
                [
                    'request_trace_id' => $trace->id,
                    'span_id' => $this->controllerSpanId,
                    'parent_span_id' => $this->rootSpanId,
                    'component' => 'controller',
                    'operation' => Str::limit($controllerLabel, 255),
                    'status' => $isError ? 'error' : 'ok',
                    'start_offset_ms' => 0.0,
                    'duration_ms' => round($totalDurationMs, 3),
                    'metadata' => json_encode([
                        'action' => $actionName,
                        'memory_peak_kb' => (int) round(memory_get_peak_usage(true) / 1024),
                    ]),
                ],
            ];

            foreach ($this->spans as $span) {
                $allSpans[] = [
                    'request_trace_id' => $trace->id,
                    'span_id' => $span['span_id'],
                    'parent_span_id' => $span['parent_span_id'],
                    'component' => $span['component'],
                    'operation' => $span['operation'],
                    'status' => $span['status'],
                    'start_offset_ms' => $span['start_offset_ms'],
                    'duration_ms' => $span['duration_ms'],
                    'metadata' => $span['metadata'] !== null ? json_encode($span['metadata']) : null,
                ];
            }

            TraceSpan::query()->insert($allSpans);

            // Periodically prune old traces beyond configured retention limit to keep DB snappy
            if (random_int(1, 50) === 1) {
                $cutoffId = RequestTrace::query()
                    ->orderByDesc('id')
                    ->skip($this->retentionLimit)
                    ->value('id');

                if ($cutoffId !== null) {
                    RequestTrace::query()->where('id', '<=', $cutoffId)->delete();
                }
            }
        } catch (Throwable) {
            // Observability must never interrupt or fail application responses.
        } finally {
            $this->persisting = false;
        }
    }

    private function resolveServiceName(Request $request, ?string $routeName): string
    {
        $path = ltrim($request->path(), '/');

        if (str_starts_with($path, 'api/v1')) {
            return 'api-v1';
        }

        if (str_starts_with($path, 'oauth/') || str_starts_with($path, '.well-known/') || str_starts_with($path, 'sso/')) {
            return 'sso-oauth';
        }

        if ($routeName !== null && str_starts_with($routeName, 'gateway.')) {
            return 'gateway';
        }

        if (str_starts_with($path, 'api/')) {
            return 'gateway';
        }

        return 'web-app';
    }
}
