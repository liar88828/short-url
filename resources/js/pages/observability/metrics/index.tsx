import { Head, router } from '@inertiajs/react';
import { CameraIcon, DatabaseIcon, HardDriveIcon, RefreshCwIcon, ServerIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import ObservabilityMetricsController, { captureSnapshot, index } from '@/actions/App/Http/Controllers/ObservabilityMetricsController';
import { playSfx } from '@/components/evangelion/sfx';
import { EvaStatTile } from '@/components/evangelion/sync/stat-tile';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EvaSelect, EvaSelectContent, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { EvaSwitch } from '@/components/evangelion/switch';
import { LatencyTrendChart, ThroughputBarChart } from './metrics-charts';
import type { MetricSeriesPoint } from './metrics-charts';

type SystemStats = {
    cpu_percent: number | null;
    load_average: string | null;
    memory_used_mb: number;
    memory_total_mb: number | null;
    memory_percent: number | null;
    php_memory_used_mb: number;
    php_memory_peak_mb: number;
    php_memory_limit: string;
    disk_used_gb: number;
    disk_total_gb: number;
    disk_used_percent: number;
    db_size_mb: number;
    db_driver: string;
    php_version: string;
    laravel_version: string;
    os_family: string;
};

type MetricsSummary = {
    total_requests: number;
    throughput_rpm: number;
    avg_latency_ms: number;
    p50_latency_ms: number;
    p95_latency_ms: number;
    p99_latency_ms: number;
    error_4xx: number;
    error_5xx: number;
    error_total: number;
    error_rate_percent: number;
    avg_sql_count: number;
    avg_sql_duration_ms: number;
};

type SnapshotPoint = {
    label: string;
    cpu_percent: number | null;
    memory_used_mb: number;
    php_memory_peak_mb: number;
    recorded_at: string;
};

type ServiceMetric = {
    service: string;
    requests: number;
    avg_latency_ms: number;
    p95_latency_ms: number;
    error_count: number;
    error_rate: number;
};

type EndpointMetric = {
    method: string;
    path: string;
    service: string;
    requests: number;
    avg_latency_ms: number;
    p95_latency_ms: number;
    max_latency_ms: number;
    error_count: number;
};

type Props = {
    range: string;
    system: SystemStats;
    summary: MetricsSummary;
    series: MetricSeriesPoint[];
    snapshots: SnapshotPoint[];
    services: ServiceMetric[];
    topEndpoints: EndpointMetric[];
};

export default function ObservabilityMetrics({ range, system, summary, series, snapshots, services, topEndpoints }: Props) {
    const [autoRefresh, setAutoRefresh] = useState(false);

    useEffect(() => {
        if (!autoRefresh) {
            return;
        }

        const timer = window.setInterval(() => {
            router.reload({
                headers: { 'X-Observability-Poll': '1' },
                preserveUrl: true,
            });
        }, 5000);

        return () => window.clearInterval(timer);
    }, [autoRefresh]);

    function handleRangeChange(nextRange: string) {
        playSfx('select');
        router.get(index().url, { range: nextRange }, { preserveState: true, replace: true });
    }

    function handleCaptureSnapshot() {
        playSfx('cut');
        router.post(
            captureSnapshot().url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    playSfx('confirm');
                    toast.success('Snapshot metrik sistem tersimpan.');
                },
                onError: () => {
                    playSfx('alert');
                    toast.error('Gagal menyimpan snapshot metrik.');
                },
            },
        );
    }

    return (
        <>
            <Head title="Observability — Metrics" />

            <div className="flex flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="TELEMETRY GRID" labelJp="性能監視" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                OBSERVABILITY // METRICS
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            System &amp; Performance Metrics
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Numerical telemetry over time: CPU, memory, request latency (P50/P95/P99), throughput, and database efficiency.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <EvaSelect value={range} onValueChange={handleRangeChange}>
                            <EvaSelectTrigger className="w-36">
                                <EvaSelectValue placeholder="Window" />
                            </EvaSelectTrigger>
                            <EvaSelectContent>
                                <EvaSelectItem value="15m">Last 15 min</EvaSelectItem>
                                <EvaSelectItem value="1h">Last 1 hour</EvaSelectItem>
                                <EvaSelectItem value="6h">Last 6 hours</EvaSelectItem>
                                <EvaSelectItem value="24h">Last 24 hours</EvaSelectItem>
                                <EvaSelectItem value="7d">Last 7 days</EvaSelectItem>
                            </EvaSelectContent>
                        </EvaSelect>

                        <label
                            className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-xs font-medium"
                            style={{
                                border: '1px solid var(--eu-border)',
                                background: 'var(--eu-surface-2)',
                                fontFamily: 'var(--eva-mono), monospace',
                            }}
                        >
                            <EvaSwitch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
                            <span>LIVE (5S)</span>
                        </label>

                        <button type="button" className="eu-btn" data-variant="nominal" onClick={handleCaptureSnapshot}>
                            <CameraIcon className="size-3.5" />
                            Capture Snapshot
                        </button>

                        <button
                            type="button"
                            className="eu-btn"
                            onClick={() => {
                                playSfx('click');
                                router.reload({ preserveUrl: true });
                            }}
                        >
                            <RefreshCwIcon className="size-3.5" />
                            Refresh
                        </button>
                    </div>
                </div>

                {/* Top 4 KPI Cards */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <EvaStatTile
                        label="HOST CPU"
                        labelJp="演算"
                        value={system.cpu_percent !== null ? system.cpu_percent : 'N/A'}
                        unit={system.cpu_percent !== null ? '%' : undefined}
                        caption={`OS: ${system.os_family}${system.load_average ? ` · Load: ${system.load_average}` : ''}`}
                        tone={system.cpu_percent !== null && system.cpu_percent > 85 ? 'alert' : 'default'}
                        border={true}
                    />
                    <EvaStatTile
                        label="MEMORY USAGE"
                        labelJp="記憶"
                        value={system.memory_percent !== null ? system.memory_percent : system.php_memory_peak_mb}
                        unit={system.memory_percent !== null ? '%' : 'MB'}
                        caption={
                            system.memory_total_mb
                                ? `${system.memory_used_mb} / ${system.memory_total_mb} MB · Peak ${system.php_memory_peak_mb} MB`
                                : `PHP Peak: ${system.php_memory_peak_mb} MB (${system.php_memory_limit})`
                        }
                        tone={system.memory_percent !== null && system.memory_percent > 85 ? 'warn' : 'ok'}
                        border={true}
                    />
                    <EvaStatTile
                        label="REQUEST LATENCY"
                        labelJp="遅延"
                        value={summary.avg_latency_ms}
                        unit="MS"
                        caption={`P50: ${summary.p50_latency_ms}ms · P95: ${summary.p95_latency_ms}ms · P99: ${summary.p99_latency_ms}ms`}
                        tone={summary.p95_latency_ms > 1000 ? 'warn' : 'default'}
                        border={true}
                    />
                    <EvaStatTile
                        label="THROUGHPUT"
                        labelJp="流量"
                        value={summary.throughput_rpm}
                        unit="REQ/M"
                        caption={`${summary.total_requests} req · ${summary.error_rate_percent}% err (${summary.error_4xx}/${summary.error_5xx})`}
                        tone={summary.error_rate_percent > 5 ? 'alert' : 'ok'}
                        border={true}
                    />
                </div>

                {/* Charts Row */}
                <div className="grid gap-6 lg:grid-cols-2">
                    <ThroughputBarChart series={series} />
                    <LatencyTrendChart series={series} />
                </div>

                {/* Infrastructure & Snapshots */}
                <div className="grid gap-6 lg:grid-cols-3">
                    <section className="flex flex-col justify-between" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                            <h2 className="flex items-center gap-2 text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                <HardDriveIcon className="size-4" />
                                Storage, DB &amp; Runtime
                            </h2>
                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                Disk capacity, database footprint, and SQL performance
                            </p>
                        </div>
                        <div className="space-y-4 p-5 text-sm">
                            <div className="space-y-1.5">
                                <div className="flex justify-between text-xs">
                                    <span style={{ color: 'var(--eu-muted)' }}>Disk Utilization</span>
                                    <span className="font-medium" style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                        {system.disk_used_gb} / {system.disk_total_gb} GB ({system.disk_used_percent}%)
                                    </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-bg)' }}>
                                    <div
                                        className="h-full transition-all"
                                        style={{
                                            width: `${Math.min(100, Math.max(0, system.disk_used_percent))}%`,
                                            background: system.disk_used_percent > 85 ? 'var(--eu-alert)' : 'var(--eu-mint)',
                                        }}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-1">
                                <div className="p-3" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                    <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--eu-muted)' }}>
                                        <DatabaseIcon className="size-3.5" style={{ color: 'var(--eu-blue)' }} />
                                        Database ({system.db_driver})
                                    </div>
                                    <div className="mt-1 text-base font-bold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-ink)' }}>
                                        {system.db_size_mb} MB
                                    </div>
                                </div>
                                <div className="p-3" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                    <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--eu-muted)' }}>
                                        <ServerIcon className="size-3.5" style={{ color: 'var(--eu-accent)' }} />
                                        SQL Efficiency
                                    </div>
                                    <div className="mt-1 text-base font-bold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-ink)' }}>
                                        {summary.avg_sql_count} q/req · {summary.avg_sql_duration_ms}ms
                                    </div>
                                </div>
                            </div>

                            <div
                                className="flex items-center justify-between pt-3 text-xs"
                                style={{ borderTop: '1px solid var(--eu-border-soft)', fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}
                            >
                                <span>PHP {system.php_version}</span>
                                <span>Laravel v{system.laravel_version}</span>
                            </div>
                        </div>
                    </section>

                    {/* Recent Resource Snapshots */}
                    <section className="lg:col-span-2" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                            <h2 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                Resource Snapshots History
                            </h2>
                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                Recorded CPU and host memory samples over the selected time window
                            </p>
                        </div>
                        <div className="p-5">
                            {snapshots.length === 0 ? (
                                <div className="flex h-40 items-center justify-center text-sm" style={{ border: '1px dashed var(--eu-border)', color: 'var(--eu-muted)' }}>
                                    Belum ada snapshot tersimpan. Klik &quot;Capture Snapshot&quot; untuk merekam sampel baru.
                                </div>
                            ) : (
                                <div tabIndex={0} role="region" aria-label="Resource snapshots table" className="max-h-52 overflow-auto">
                                    <table className="w-full border-collapse text-left text-xs">
                                        <thead
                                            className="sticky top-0 font-mono uppercase"
                                            style={{ borderBottom: '1px solid var(--eu-border)', background: 'var(--eu-surface-2)', color: 'var(--eu-muted)' }}
                                        >
                                            <tr>
                                                <th className="px-3 py-2">Time</th>
                                                <th className="px-3 py-2">CPU %</th>
                                                <th className="px-3 py-2">Host RAM</th>
                                                <th className="px-3 py-2">PHP Peak RAM</th>
                                            </tr>
                                        </thead>
                                        <tbody style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                            {[...snapshots].reverse().map((snap, idx) => (
                                                <tr key={`${snap.recorded_at}-${idx}`} style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                                                    <td className="px-3 py-2" style={{ color: 'var(--eu-muted)' }}>
                                                        {snap.label}
                                                    </td>
                                                    <td className="px-3 py-2 font-semibold" style={{ color: 'var(--eu-accent)' }}>
                                                        {snap.cpu_percent !== null ? `${snap.cpu_percent}%` : '-'}
                                                    </td>
                                                    <td className="px-3 py-2">{snap.memory_used_mb} MB</td>
                                                    <td className="px-3 py-2">{snap.php_memory_peak_mb} MB</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* Service Breakdown & Slowest Endpoints */}
                <div className="grid gap-6 lg:grid-cols-3">
                    <section style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                            <h2 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                Service Breakdown
                            </h2>
                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                Traffic distribution by internal subsystem
                            </p>
                        </div>
                        <div className="p-5">
                            {services.length === 0 ? (
                                <p className="py-6 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                    Belum ada trafik di rentang ini.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {services.map((svc) => (
                                        <div key={svc.service} className="p-3" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                            <div className="flex items-center justify-between">
                                                <span className="eu-badge" data-variant="blue">
                                                    {svc.service}
                                                </span>
                                                <span className="text-xs font-semibold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                                    {svc.requests} reqs
                                                </span>
                                            </div>
                                            <div className="mt-2 flex items-center justify-between text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                <span>
                                                    Avg: {svc.avg_latency_ms}ms · P95: {svc.p95_latency_ms}ms
                                                </span>
                                                <span style={{ color: svc.error_rate > 0 ? 'var(--eu-alert)' : 'var(--eu-mint)' }}>{svc.error_rate}% err</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="lg:col-span-2" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                            <h2 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                Slowest Endpoints (by P95 Latency)
                            </h2>
                            <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                Routes contributing highest response latency in this time window
                            </p>
                        </div>
                        <div className="p-5">
                            <div tabIndex={0} role="region" aria-label="Slowest endpoints table" className="max-h-80 overflow-auto">
                                <table className="w-full border-collapse text-left text-xs">
                                    <thead
                                        className="sticky top-0 font-mono uppercase"
                                        style={{ borderBottom: '1px solid var(--eu-border)', background: 'var(--eu-surface-2)', color: 'var(--eu-muted)' }}
                                    >
                                        <tr>
                                            <th className="px-3 py-2">Endpoint</th>
                                            <th className="px-3 py-2">Service</th>
                                            <th className="px-3 py-2 text-right">Hits</th>
                                            <th className="px-3 py-2 text-right">Avg</th>
                                            <th className="px-3 py-2 text-right">P95</th>
                                            <th className="px-3 py-2 text-right">Max</th>
                                            <th className="px-3 py-2 text-right">Errors</th>
                                        </tr>
                                    </thead>
                                    <tbody style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                        {topEndpoints.length > 0 ? (
                                            topEndpoints.map((ep, idx) => (
                                                <tr key={`${ep.method}-${ep.path}-${idx}`} style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                                                    <td className="max-w-xs px-3 py-2.5">
                                                        <div className="flex items-center gap-1.5 truncate">
                                                            <span className="eu-badge">{ep.method}</span>
                                                            <span className="truncate font-medium" style={{ color: 'var(--eu-ink)' }}>
                                                                {ep.path}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-2.5" style={{ color: 'var(--eu-muted)' }}>
                                                        {ep.service}
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right">{ep.requests}</td>
                                                    <td className="px-3 py-2.5 text-right">{ep.avg_latency_ms}ms</td>
                                                    <td className="px-3 py-2.5 text-right font-semibold" style={{ color: 'var(--eu-accent)' }}>
                                                        {ep.p95_latency_ms}ms
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right">{ep.max_latency_ms}ms</td>
                                                    <td
                                                        className="px-3 py-2.5 text-right"
                                                        style={{ color: ep.error_count > 0 ? 'var(--eu-alert)' : 'var(--eu-muted)', fontWeight: ep.error_count > 0 ? 700 : 400 }}
                                                    >
                                                        {ep.error_count}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={7} className="px-3 py-8 text-center" style={{ color: 'var(--eu-muted)' }}>
                                                    Belum ada data endpoint pada rentang ini.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}

ObservabilityMetrics.layout = {
    breadcrumbs: [
        { title: 'Observability', href: '#' },
        { title: 'Metrics', href: ObservabilityMetricsController.index().url },
    ],
};
