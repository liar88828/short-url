<?php

namespace App\Services;

use App\Models\RequestTrace;
use App\Models\TraceSpan;
use Illuminate\Pagination\LengthAwarePaginator;

class ObservabilityTracesService
{
    /**
     * Get filtered and paginated distributed request traces.
     *
     * @return array{traces: LengthAwarePaginator<int, RequestTrace>, summary: array<string, mixed>}
     */
    public function getTracesData(
        string $search = '',
        string $service = '',
        string $method = '',
        string $status = '',
    ): array {
        $traces = RequestTrace::query()
            ->with(['user:id,name,email'])
            ->withCount('spans')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($sub) use ($search): void {
                    $sub->where('trace_id', 'like', "%{$search}%")
                        ->orWhere('path', 'like', "%{$search}%")
                        ->orWhere('route_name', 'like', "%{$search}%")
                        ->orWhere('error_message', 'like', "%{$search}%");
                });
            })
            ->when($service !== '' && $service !== 'all', function ($query) use ($service): void {
                $query->where('service_name', $service);
            })
            ->when($method !== '' && $method !== 'all', function ($query) use ($method): void {
                $query->where('method', strtoupper($method));
            })
            ->when($status !== '' && $status !== 'all', function ($query) use ($status): void {
                match ($status) {
                    'errors' => $query->where('is_error', true),
                    'slow' => $query->where('duration_ms', '>=', 200),
                    '2xx' => $query->whereBetween('status_code', [200, 299]),
                    '4xx' => $query->whereBetween('status_code', [400, 499]),
                    '5xx' => $query->where('status_code', '>=', 500),
                    default => null,
                };
            })
            ->orderByDesc('started_at')
            ->orderByDesc('id')
            ->paginate(25)
            ->withQueryString();

        $allDurations = RequestTrace::query()
            ->orderBy('duration_ms')
            ->pluck('duration_ms')
            ->map(fn ($v): int => (int) $v)
            ->all();

        $totalTraces = count($allDurations);
        $p95Index = $totalTraces > 0 ? max(0, min($totalTraces - 1, (int) ceil(0.95 * $totalTraces) - 1)) : 0;

        $summary = [
            'total_traces' => $totalTraces,
            'avg_duration_ms' => $totalTraces > 0 ? round(array_sum($allDurations) / $totalTraces, 1) : 0.0,
            'p95_duration_ms' => $totalTraces > 0 ? (float) $allDurations[$p95Index] : 0.0,
            'slow_traces' => RequestTrace::query()->where('duration_ms', '>=', 200)->count(),
            'error_traces' => RequestTrace::query()->where('is_error', true)->count(),
            'total_spans' => TraceSpan::query()->count(),
        ];

        return [
            'traces' => $traces,
            'summary' => $summary,
        ];
    }

    /**
     * Build full distributed waterfall breakdown and bottleneck analysis for a trace.
     *
     * @return array<string, mixed>
     */
    public function getTraceDetail(RequestTrace $requestTrace): array
    {
        $requestTrace->load([
            'user:id,name,email',
            'spans' => fn ($query) => $query->orderBy('start_offset_ms')->orderBy('id'),
        ]);

        $spans = $requestTrace->spans;
        $leafSpans = $spans->reject(fn (TraceSpan $span): bool => in_array($span->component, ['http.server', 'controller'], true));

        $bottleneck = $leafSpans->sortByDesc('duration_ms')->first() ?? $spans->sortByDesc('duration_ms')->first();

        $componentBreakdown = $spans->groupBy('component')->map(function ($group, string $component): array {
            return [
                'component' => $component,
                'count' => $group->count(),
                'total_ms' => round((float) $group->sum('duration_ms'), 2),
            ];
        })->values()->all();

        return [
            'trace' => $requestTrace,
            'bottleneck' => $bottleneck,
            'componentBreakdown' => $componentBreakdown,
        ];
    }

    public function clearTraces(): void
    {
        RequestTrace::query()->delete();
    }
}
