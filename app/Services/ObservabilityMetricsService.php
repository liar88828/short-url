<?php

namespace App\Services;

use App\Models\GlobalSetting;
use App\Models\RequestTrace;
use App\Models\SystemMetricSnapshot;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class ObservabilityMetricsService
{
    /**
     * Collect live runtime, OS, storage, and application performance metrics.
     *
     * @return array<string, mixed>
     */
    public function getMetricsData(string $range = '1h'): array
    {
        [$since, $bucketSeconds, $bucketCount, $labelFormat] = $this->resolveWindow($range);

        $system = $this->collectCurrentSystemMetrics();

        // Throttled automatic snapshot recording based on GlobalSetting
        $settings = GlobalSetting::current();
        if (
            ! app()->runningUnitTests()
            && $settings->is_observability_metrics_snapshot_enabled
            && Cache::add('observability:auto_snapshot', true, max(10, $settings->observability_metrics_snapshot_interval_seconds))
        ) {
            $this->recordSnapshot($system);
        }

        $traces = RequestTrace::query()
            ->where('started_at', '>=', $since)
            ->orderBy('started_at')
            ->get([
                'id',
                'method',
                'path',
                'service_name',
                'status_code',
                'duration_ms',
                'sql_count',
                'sql_duration_ms',
                'is_error',
                'started_at',
            ]);

        $totalRequests = $traces->count();
        $windowMinutes = max(1.0, $since->diffInSeconds(Carbon::now()) / 60);
        $throughputRpm = round($totalRequests / $windowMinutes, 2);

        $durations = $traces->pluck('duration_ms')->map(fn ($v): int => (int) $v)->sort()->values()->all();
        $avgLatencyMs = $totalRequests > 0 ? round(array_sum($durations) / $totalRequests, 1) : 0.0;
        $p50LatencyMs = $this->percentile($durations, 50);
        $p95LatencyMs = $this->percentile($durations, 95);
        $p99LatencyMs = $this->percentile($durations, 99);

        $error4xx = $traces->filter(fn (RequestTrace $t): bool => $t->status_code >= 400 && $t->status_code < 500)->count();
        $error5xx = $traces->filter(fn (RequestTrace $t): bool => $t->status_code >= 500)->count();
        $errorTotal = $error4xx + $error5xx;
        $errorRatePercent = $totalRequests > 0 ? round(($errorTotal / $totalRequests) * 100, 2) : 0.0;

        $avgSqlCount = $totalRequests > 0 ? round((float) $traces->avg('sql_count'), 1) : 0.0;
        $avgSqlDurationMs = $totalRequests > 0 ? round((float) $traces->avg('sql_duration_ms'), 2) : 0.0;

        // Time-series buckets for throughput, errors & latency
        $series = $this->buildTimeSeries($traces->all(), $since, $bucketSeconds, $bucketCount, $labelFormat);

        // Snapshots for CPU & Memory history
        $snapshots = SystemMetricSnapshot::query()
            ->where('recorded_at', '>=', $since)
            ->orderBy('recorded_at')
            ->limit(60)
            ->get()
            ->map(fn (SystemMetricSnapshot $s): array => [
                'label' => $s->recorded_at->format($labelFormat),
                'cpu_percent' => $s->cpu_percent !== null ? round($s->cpu_percent, 1) : null,
                'memory_used_mb' => round($s->memory_used_mb, 1),
                'php_memory_peak_mb' => round($s->php_memory_peak_mb, 2),
                'recorded_at' => $s->recorded_at->toIso8601String(),
            ])
            ->values()
            ->all();

        // Breakdown by service
        $services = $traces->groupBy('service_name')->map(function ($group, string $serviceName): array {
            $count = $group->count();
            $errs = $group->where('is_error', true)->count();
            $durs = $group->pluck('duration_ms')->map(fn ($v): int => (int) $v)->sort()->values()->all();

            return [
                'service' => $serviceName,
                'requests' => $count,
                'avg_latency_ms' => $count > 0 ? round(array_sum($durs) / $count, 1) : 0.0,
                'p95_latency_ms' => $this->percentile($durs, 95),
                'error_count' => $errs,
                'error_rate' => $count > 0 ? round(($errs / $count) * 100, 1) : 0.0,
            ];
        })->sortByDesc('requests')->values()->all();

        // Top slowest endpoints
        $endpoints = $traces->groupBy(fn (RequestTrace $t): string => "{$t->method} {$t->path}")
            ->map(function ($group): array {
                /** @var RequestTrace $first */
                $first = $group->first();
                $count = $group->count();
                $durs = $group->pluck('duration_ms')->map(fn ($v): int => (int) $v)->sort()->values()->all();
                $errs = $group->where('is_error', true)->count();

                return [
                    'method' => $first->method,
                    'path' => $first->path,
                    'service' => $first->service_name,
                    'requests' => $count,
                    'avg_latency_ms' => $count > 0 ? round(array_sum($durs) / $count, 1) : 0.0,
                    'p95_latency_ms' => $this->percentile($durs, 95),
                    'max_latency_ms' => $durs !== [] ? max($durs) : 0,
                    'error_count' => $errs,
                ];
            })
            ->sortByDesc('p95_latency_ms')
            ->take(12)
            ->values()
            ->all();

        return [
            'range' => $range,
            'system' => $system,
            'summary' => [
                'total_requests' => $totalRequests,
                'throughput_rpm' => $throughputRpm,
                'avg_latency_ms' => $avgLatencyMs,
                'p50_latency_ms' => $p50LatencyMs,
                'p95_latency_ms' => $p95LatencyMs,
                'p99_latency_ms' => $p99LatencyMs,
                'error_4xx' => $error4xx,
                'error_5xx' => $error5xx,
                'error_total' => $errorTotal,
                'error_rate_percent' => $errorRatePercent,
                'avg_sql_count' => $avgSqlCount,
                'avg_sql_duration_ms' => $avgSqlDurationMs,
            ],
            'series' => $series,
            'snapshots' => $snapshots,
            'services' => $services,
            'topEndpoints' => $endpoints,
        ];
    }

    /**
     * Collect live host and PHP runtime stats and persist a SystemMetricSnapshot.
     */
    public function captureAndPersistSnapshot(): SystemMetricSnapshot
    {
        $system = $this->collectCurrentSystemMetrics();

        return $this->recordSnapshot($system);
    }

    /**
     * Collect live CPU, RAM, PHP runtime, disk, and database telemetry.
     *
     * @return array<string, mixed>
     */
    public function collectCurrentSystemMetrics(): array
    {
        $phpMemUsedMb = round(memory_get_usage(true) / 1048576, 2);
        $phpMemPeakMb = round(memory_get_peak_usage(true) / 1048576, 2);
        $phpMemoryLimit = (string) ini_get('memory_limit');

        $basePath = base_path();
        $diskFree = @disk_free_space($basePath) ?: 0;
        $diskTotal = @disk_total_space($basePath) ?: 0;
        $diskUsed = max(0, $diskTotal - $diskFree);
        $diskUsedPercent = $diskTotal > 0 ? round(($diskUsed / $diskTotal) * 100, 1) : 0.0;

        $dbPath = config('database.default') === 'sqlite' ? config('database.connections.sqlite.database') : null;
        $dbSizeMb = is_string($dbPath) && is_file($dbPath)
            ? round((filesize($dbPath) ?: 0) / 1048576, 2)
            : 0.0;

        $hostHw = $this->readHostHardwareStats();

        $hostMemTotalMb = $hostHw['memory_total_mb'];
        $hostMemUsedMb = $hostHw['memory_used_mb'] ?? $phpMemUsedMb;
        $hostMemPercent = ($hostMemTotalMb !== null && $hostMemTotalMb > 0)
            ? round(($hostMemUsedMb / $hostMemTotalMb) * 100, 1)
            : null;

        return [
            'cpu_percent' => $hostHw['cpu_percent'],
            'load_average' => $hostHw['load_average'],
            'memory_used_mb' => round((float) $hostMemUsedMb, 1),
            'memory_total_mb' => $hostMemTotalMb !== null ? round((float) $hostMemTotalMb, 1) : null,
            'memory_percent' => $hostMemPercent,
            'php_memory_used_mb' => $phpMemUsedMb,
            'php_memory_peak_mb' => $phpMemPeakMb,
            'php_memory_limit' => $phpMemoryLimit,
            'disk_used_gb' => round($diskUsed / 1073741824, 2),
            'disk_total_gb' => round($diskTotal / 1073741824, 2),
            'disk_used_percent' => $diskUsedPercent,
            'db_size_mb' => $dbSizeMb,
            'db_driver' => DB::getDriverName(),
            'php_version' => PHP_VERSION,
            'laravel_version' => app()->version(),
            'os_family' => PHP_OS_FAMILY,
        ];
    }

    /**
     * @param  array<string, mixed>  $system
     */
    private function recordSnapshot(array $system): SystemMetricSnapshot
    {
        $oneMinAgo = Carbon::now()->subMinute();
        $recent = RequestTrace::query()->where('started_at', '>=', $oneMinAgo)->get(['duration_ms', 'is_error']);
        $recentCount = $recent->count();

        $snapshot = SystemMetricSnapshot::query()->create([
            'cpu_percent' => $system['cpu_percent'],
            'memory_used_mb' => (float) $system['memory_used_mb'],
            'memory_total_mb' => $system['memory_total_mb'],
            'php_memory_peak_mb' => (float) $system['php_memory_peak_mb'],
            'disk_used_percent' => (float) $system['disk_used_percent'],
            'db_size_mb' => (float) $system['db_size_mb'],
            'requests_per_min' => (float) $recentCount,
            'avg_latency_ms' => $recentCount > 0 ? round((float) $recent->avg('duration_ms'), 1) : 0.0,
            'error_rate_percent' => $recentCount > 0
                ? round(($recent->where('is_error', true)->count() / $recentCount) * 100, 2)
                : 0.0,
            'recorded_at' => Carbon::now(),
        ]);

        // Retain latest 500 snapshots
        $cutoff = SystemMetricSnapshot::query()->orderByDesc('id')->skip(500)->value('id');
        if ($cutoff !== null) {
            SystemMetricSnapshot::query()->where('id', '<=', $cutoff)->delete();
        }

        return $snapshot;
    }

    /**
     * Read host CPU & RAM metrics cached briefly so page requests stay instant.
     *
     * @return array{cpu_percent: ?float, memory_used_mb: ?float, memory_total_mb: ?float, load_average: ?string}
     */
    private function readHostHardwareStats(): array
    {
        if (app()->runningUnitTests()) {
            return [
                'cpu_percent' => 12.5,
                'memory_used_mb' => 2048.0,
                'memory_total_mb' => 8192.0,
                'load_average' => '0.42, 0.38, 0.35',
            ];
        }

        return Cache::remember('observability:host_hw_stats', 15, function (): array {
            $cpuPercent = null;
            $memoryUsedMb = null;
            $memoryTotalMb = null;
            $loadAverage = null;

            if (function_exists('sys_getloadavg')) {
                $loads = @sys_getloadavg();
                if (is_array($loads) && count($loads) >= 3) {
                    $loadAverage = sprintf('%.2f, %.2f, %.2f', $loads[0], $loads[1], $loads[2]);
                }
            }

            if (PHP_OS_FAMILY === 'Linux') {
                if (is_readable('/proc/meminfo')) {
                    $meminfo = (string) file_get_contents('/proc/meminfo');
                    if (preg_match('/MemTotal:\s+(\d+)\s+kB/', $meminfo, $mTotal) && preg_match('/MemAvailable:\s+(\d+)\s+kB/', $meminfo, $mAvail)) {
                        $totalKb = (float) $mTotal[1];
                        $availKb = (float) $mAvail[1];
                        $memoryTotalMb = $totalKb / 1024;
                        $memoryUsedMb = max(0.0, ($totalKb - $availKb) / 1024);
                    }
                }
                if (is_readable('/proc/loadavg') && function_exists('shell_exec')) {
                    $loads = @sys_getloadavg();
                    $cores = max(1, (int) trim((string) @shell_exec('nproc 2>/dev/null')));
                    if (is_array($loads)) {
                        $cpuPercent = min(100.0, round(($loads[0] / $cores) * 100, 1));
                    }
                }
            } elseif (PHP_OS_FAMILY === 'Windows' && function_exists('shell_exec')) {
                $raw = @shell_exec('powershell -NoProfile -NonInteractive -Command "$os = Get-CimInstance Win32_OperatingSystem; $cpu = (Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average; [pscustomobject]@{ cpu = $cpu; total_kb = $os.TotalVisibleMemorySize; free_kb = $os.FreePhysicalMemory } | ConvertTo-Json -Compress" 2>NUL');
                if (is_string($raw) && trim($raw) !== '') {
                    $decoded = json_decode(trim($raw), true);
                    if (is_array($decoded)) {
                        $cpuPercent = isset($decoded['cpu']) ? round((float) $decoded['cpu'], 1) : null;
                        if (isset($decoded['total_kb'], $decoded['free_kb'])) {
                            $totalKb = (float) $decoded['total_kb'];
                            $freeKb = (float) $decoded['free_kb'];
                            $memoryTotalMb = $totalKb / 1024;
                            $memoryUsedMb = max(0.0, ($totalKb - $freeKb) / 1024);
                        }
                    }
                }
            }

            return [
                'cpu_percent' => $cpuPercent,
                'memory_used_mb' => $memoryUsedMb,
                'memory_total_mb' => $memoryTotalMb,
                'load_average' => $loadAverage,
            ];
        });
    }

    /**
     * @param  list<RequestTrace>  $traces
     * @return list<array<string, mixed>>
     */
    private function buildTimeSeries(array $traces, Carbon $since, int $bucketSeconds, int $bucketCount, string $labelFormat): array
    {
        $buckets = [];
        $sinceTs = $since->getTimestamp();

        for ($i = 0; $i < $bucketCount; $i++) {
            $bucketStart = $sinceTs + ($i * $bucketSeconds);
            $buckets[$i] = [
                'label' => Carbon::createFromTimestamp($bucketStart)->format($labelFormat),
                'requests' => 0,
                'errors' => 0,
                'durations' => [],
            ];
        }

        foreach ($traces as $trace) {
            $ts = $trace->started_at->getTimestamp();
            $idx = (int) floor(($ts - $sinceTs) / $bucketSeconds);
            if ($idx < 0 || $idx >= $bucketCount) {
                $idx = max(0, min($bucketCount - 1, $idx));
            }

            $buckets[$idx]['requests']++;
            if ($trace->is_error) {
                $buckets[$idx]['errors']++;
            }
            $buckets[$idx]['durations'][] = (int) $trace->duration_ms;
        }

        $result = [];
        foreach ($buckets as $bucket) {
            $durs = $bucket['durations'];
            sort($durs);
            $count = count($durs);

            $result[] = [
                'label' => $bucket['label'],
                'requests' => $bucket['requests'],
                'errors' => $bucket['errors'],
                'avg_latency_ms' => $count > 0 ? round(array_sum($durs) / $count, 1) : 0.0,
                'p95_latency_ms' => $this->percentile($durs, 95),
            ];
        }

        return $result;
    }

    /**
     * @return array{0: Carbon, 1: int, 2: int, 3: string}
     */
    private function resolveWindow(string $range): array
    {
        $now = Carbon::now();

        return match ($range) {
            '15m' => [$now->copy()->subMinutes(15), 60, 15, 'H:i'],
            '6h' => [$now->copy()->subHours(6), 900, 24, 'H:i'],
            '24h' => [$now->copy()->subHours(24), 3600, 24, 'H:i'],
            '7d' => [$now->copy()->subDays(7), 86400, 7, 'd M'],
            default => [$now->copy()->subHour(), 300, 12, 'H:i'], // 1h
        };
    }

    /**
     * @param  list<int>  $sorted
     */
    private function percentile(array $sorted, float $percentile): float
    {
        $count = count($sorted);
        if ($count === 0) {
            return 0.0;
        }

        $index = (int) ceil(($percentile / 100) * $count) - 1;
        $index = max(0, min($count - 1, $index));

        return (float) $sorted[$index];
    }
}
