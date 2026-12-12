import { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { captureSnapshot, index } from '@/actions/App/Http/Controllers/ObservabilityMetricsController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { LatencyTrendChart, ThroughputBarChart } from './metrics-charts';
import type { MetricSeriesPoint } from './metrics-charts';
import { ActivityIcon, CameraIcon, CpuIcon, DatabaseIcon, GaugeIcon, HardDriveIcon, MemoryStickIcon, RefreshCwIcon, ServerIcon, ZapIcon } from 'lucide-react';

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
        router.get(index().url, { range: nextRange }, { preserveState: true, replace: true });
    }

    function handleCaptureSnapshot() {
        router.post(
            captureSnapshot().url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Snapshot metrik sistem tersimpan.'),
                onError: () => toast.error('Gagal menyimpan snapshot metrik.'),
            },
        );
    }

    return (
        <>
            <Head title="Observability — Metrics" />

            <div className="flex flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <ActivityIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">System & Performance Metrics</h1>
                            <p className="text-sm text-muted-foreground">Numerical telemetry over time: CPU, memory, request latency (P50/P95/P99), throughput, and database efficiency.</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <Select value={range} onValueChange={handleRangeChange}>
                            <SelectTrigger className="w-36">
                                <SelectValue placeholder="Window" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="15m">Last 15 min</SelectItem>
                                <SelectItem value="1h">Last 1 hour</SelectItem>
                                <SelectItem value="6h">Last 6 hours</SelectItem>
                                <SelectItem value="24h">Last 24 hours</SelectItem>
                                <SelectItem value="7d">Last 7 days</SelectItem>
                            </SelectContent>
                        </Select>

                        <label className="flex cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-xs font-medium">
                            <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
                            <span>Live (5s)</span>
                        </label>

                        <Button variant="outline" size="sm" onClick={handleCaptureSnapshot}>
                            <CameraIcon className="mr-1.5 h-3.5 w-3.5" />
                            Capture Snapshot
                        </Button>

                        <Button variant="outline" size="sm" onClick={() => router.reload({ preserveUrl: true })}>
                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5" />
                            Refresh
                        </Button>
                    </div>
                </div>

                {/* Top 4 KPI Cards */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription className="flex items-center justify-between">
                                <span>Host CPU Utilization</span>
                                <CpuIcon className="h-4 w-4 text-primary" />
                            </CardDescription>
                            <CardTitle className="text-2xl font-bold tabular-nums">{system.cpu_percent !== null ? `${system.cpu_percent}%` : 'N/A'}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <Progress value={system.cpu_percent ?? 0} className="h-2" />
                            <p className="text-xs text-muted-foreground">
                                OS: {system.os_family} {system.load_average ? `· Load: ${system.load_average}` : ''}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription className="flex items-center justify-between">
                                <span>Memory Usage</span>
                                <MemoryStickIcon className="h-4 w-4 text-emerald-500" />
                            </CardDescription>
                            <CardTitle className="text-2xl font-bold tabular-nums">{system.memory_percent !== null ? `${system.memory_percent}%` : `${system.php_memory_peak_mb} MB`}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <Progress value={system.memory_percent ?? 20} className="h-2" />
                            <p className="text-xs text-muted-foreground">
                                {system.memory_total_mb ? `${system.memory_used_mb} / ${system.memory_total_mb} MB Host · ` : ''}
                                PHP Peak: {system.php_memory_peak_mb} MB ({system.php_memory_limit})
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription className="flex items-center justify-between">
                                <span>Request Latency</span>
                                <GaugeIcon className="h-4 w-4 text-amber-500" />
                            </CardDescription>
                            <CardTitle className="text-2xl font-bold tabular-nums">{summary.avg_latency_ms} ms</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-2 font-mono text-xs text-muted-foreground">
                                <span>P50: {summary.p50_latency_ms}ms</span>
                                <span>·</span>
                                <span className="text-amber-600 dark:text-amber-400">P95: {summary.p95_latency_ms}ms</span>
                                <span>·</span>
                                <span className="text-rose-600 dark:text-rose-400">P99: {summary.p99_latency_ms}ms</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription className="flex items-center justify-between">
                                <span>Throughput & Error Rate</span>
                                <ZapIcon className="h-4 w-4 text-sky-500" />
                            </CardDescription>
                            <CardTitle className="text-2xl font-bold tabular-nums">{summary.throughput_rpm} req/m</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>{summary.total_requests} requests</span>
                                <Badge
                                    variant="outline"
                                    className={
                                        summary.error_rate_percent > 5
                                            ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    }
                                >
                                    {summary.error_rate_percent}% err ({summary.error_4xx} 4xx / {summary.error_5xx} 5xx)
                                </Badge>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Charts Row */}
                <div className="grid gap-6 lg:grid-cols-2">
                    <ThroughputBarChart series={series} />
                    <LatencyTrendChart series={series} />
                </div>

                {/* Infrastructure & Snapshots */}
                <div className="grid gap-6 lg:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <HardDriveIcon className="h-4 w-4 text-primary" />
                                Storage, DB & Runtime
                            </CardTitle>
                            <CardDescription>Disk capacity, database footprint, and SQL performance</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                            <div className="space-y-1.5">
                                <div className="flex justify-between text-xs">
                                    <span className="text-muted-foreground">Disk Utilization</span>
                                    <span className="font-mono font-medium">
                                        {system.disk_used_gb} / {system.disk_total_gb} GB ({system.disk_used_percent}%)
                                    </span>
                                </div>
                                <Progress value={system.disk_used_percent} className="h-2" />
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-1">
                                <div className="rounded-lg border bg-muted/30 p-3">
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <DatabaseIcon className="h-3.5 w-3.5" />
                                        Database ({system.db_driver})
                                    </div>
                                    <div className="mt-1 font-mono text-base font-bold">{system.db_size_mb} MB</div>
                                </div>
                                <div className="rounded-lg border bg-muted/30 p-3">
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <ServerIcon className="h-3.5 w-3.5" />
                                        SQL Efficiency
                                    </div>
                                    <div className="mt-1 font-mono text-base font-bold">
                                        {summary.avg_sql_count} q/req · {summary.avg_sql_duration_ms}ms
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                                <span>PHP {system.php_version}</span>
                                <span>Laravel v{system.laravel_version}</span>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Recent Resource Snapshots */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-base">Resource Snapshots History</CardTitle>
                            <CardDescription>Recorded CPU and host memory samples over the selected time window</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {snapshots.length === 0 ? (
                                <div className="flex h-40 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                                    Belum ada snapshot tersimpan. Klik "Capture Snapshot" untuk merekam sampel baru.
                                </div>
                            ) : (
                                <div tabIndex={0} role="region" aria-label="Resource snapshots table" className="max-h-52 overflow-auto">
                                    <table className="w-full border-collapse text-left text-xs">
                                        <thead className="sticky top-0 border-b bg-muted/90">
                                            <tr className="text-muted-foreground">
                                                <th className="px-3 py-2">Time</th>
                                                <th className="px-3 py-2">CPU %</th>
                                                <th className="px-3 py-2">Host RAM</th>
                                                <th className="px-3 py-2">PHP Peak RAM</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y font-mono">
                                            {[...snapshots].reverse().map((snap, idx) => (
                                                <tr key={`${snap.recorded_at}-${idx}`} className="hover:bg-muted/30">
                                                    <td className="px-3 py-2 text-muted-foreground">{snap.label}</td>
                                                    <td className="px-3 py-2 font-semibold">{snap.cpu_percent !== null ? `${snap.cpu_percent}%` : '-'}</td>
                                                    <td className="px-3 py-2">{snap.memory_used_mb} MB</td>
                                                    <td className="px-3 py-2">{snap.php_memory_peak_mb} MB</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Service Breakdown & Slowest Endpoints */}
                <div className="grid gap-6 lg:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Service Breakdown</CardTitle>
                            <CardDescription>Traffic distribution by internal subsystem</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {services.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">Belum ada trafik di rentang ini.</p>
                            ) : (
                                <div className="space-y-3">
                                    {services.map((svc) => (
                                        <div key={svc.service} className="rounded-lg border p-3">
                                            <div className="flex items-center justify-between">
                                                <Badge variant="secondary" className="font-mono text-xs">
                                                    {svc.service}
                                                </Badge>
                                                <span className="font-mono text-xs font-semibold">{svc.requests} reqs</span>
                                            </div>
                                            <div className="mt-2 flex items-center justify-between font-mono text-xs text-muted-foreground">
                                                <span>
                                                    Avg: {svc.avg_latency_ms}ms · P95: {svc.p95_latency_ms}ms
                                                </span>
                                                <span className={svc.error_rate > 0 ? 'text-rose-600 dark:text-rose-400' : ''}>{svc.error_rate}% err</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-base">Slowest Endpoints (by P95 Latency)</CardTitle>
                            <CardDescription>Routes contributing highest response latency in this time window</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div tabIndex={0} role="region" aria-label="Slowest endpoints table" className="max-h-80 overflow-auto">
                                <table className="w-full border-collapse text-left text-xs">
                                    <thead className="sticky top-0 border-b bg-muted/95">
                                        <tr className="text-muted-foreground">
                                            <th className="px-3 py-2">Endpoint</th>
                                            <th className="px-3 py-2">Service</th>
                                            <th className="px-3 py-2 text-right">Hits</th>
                                            <th className="px-3 py-2 text-right">Avg</th>
                                            <th className="px-3 py-2 text-right">P95</th>
                                            <th className="px-3 py-2 text-right">Max</th>
                                            <th className="px-3 py-2 text-right">Errors</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y font-mono">
                                        {topEndpoints.length > 0 ? (
                                            topEndpoints.map((ep, idx) => (
                                                <tr key={`${ep.method}-${ep.path}-${idx}`} className="hover:bg-muted/40">
                                                    <td className="max-w-xs px-3 py-2.5">
                                                        <div className="flex items-center gap-1.5 truncate">
                                                            <Badge variant="outline" className="text-[10px] font-bold">
                                                                {ep.method}
                                                            </Badge>
                                                            <span className="truncate font-medium text-foreground">{ep.path}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-2.5 text-muted-foreground">{ep.service}</td>
                                                    <td className="px-3 py-2.5 text-right">{ep.requests}</td>
                                                    <td className="px-3 py-2.5 text-right">{ep.avg_latency_ms}ms</td>
                                                    <td className="px-3 py-2.5 text-right font-semibold text-amber-600 dark:text-amber-400">{ep.p95_latency_ms}ms</td>
                                                    <td className="px-3 py-2.5 text-right">{ep.max_latency_ms}ms</td>
                                                    <td className={`px-3 py-2.5 text-right ${ep.error_count > 0 ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-muted-foreground'}`}>
                                                        {ep.error_count}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">
                                                    Belum ada data endpoint pada rentang ini.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}
