import { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { clear, index } from '@/actions/App/Http/Controllers/ObservabilityTracesController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { CopyButton } from '@/components/copy-button';
import { Pagination } from '@/components/pagination';
import { toast } from 'sonner';
import { TraceWaterfallModal } from './trace-waterfall-modal';
import type { RequestTraceRow } from './trace-waterfall-modal';
import type { PaginatedData } from '@/types';
import { DatabaseIcon, GitForkIcon, GlobeIcon, LayersIcon, RefreshCwIcon, SearchIcon, Trash2Icon } from 'lucide-react';

type TracesSummary = {
    total_traces: number;
    avg_duration_ms: number;
    p95_duration_ms: number;
    slow_traces: number;
    error_traces: number;
    total_spans: number;
};

type Props = {
    traces: PaginatedData<RequestTraceRow>;
    summary: TracesSummary;
    filters: {
        search: string;
        service: string;
        method: string;
        status: string;
    };
};

export default function ObservabilityTraces({ traces, summary, filters }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [service, setService] = useState(filters.service || 'all');
    const [method, setMethod] = useState(filters.method || 'all');
    const [status, setStatus] = useState(filters.status || 'all');
    const [selectedTraceId, setSelectedTraceId] = useState<number | null>(null);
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

    function applyFilters(overrides: Record<string, string | number | undefined>) {
        router.get(
            index().url,
            {
                search: search.trim() || undefined,
                service: service !== 'all' ? service : undefined,
                method: method !== 'all' ? method : undefined,
                status: status !== 'all' ? status : undefined,
                ...overrides,
            },
            { preserveState: true, replace: true },
        );
    }

    function handleClearTraces() {
        if (!confirm('Hapus seluruh riwayat distributed trace?')) {
            return;
        }

        router.delete(clear().url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Semua trace berhasil dihapus.'),
            onError: () => toast.error('Gagal menghapus trace.'),
        });
    }

    return (
        <>
            <Head title="Observability — Traces" />

            <TraceWaterfallModal traceId={selectedTraceId} onClose={() => setSelectedTraceId(null)} />

            <div className="flex flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <GitForkIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">Distributed Traces</h1>
                            <p className="text-sm text-muted-foreground">
                                Captures request execution paths across middleware, controllers, SQL queries, and upstream HTTP calls to pinpoint bottlenecks.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <label className="flex cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-xs font-medium">
                            <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
                            <span>Live (5s)</span>
                        </label>
                        <Button variant="outline" size="sm" onClick={() => router.reload({ preserveUrl: true })}>
                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5" />
                            Refresh
                        </Button>
                        <Button variant="destructive" size="sm" onClick={handleClearTraces}>
                            <Trash2Icon className="mr-1.5 h-3.5 w-3.5" />
                            Clear Traces
                        </Button>
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Total Traces</CardDescription>
                            <CardTitle className="text-2xl font-bold tabular-nums">{summary.total_traces}</CardTitle>
                        </CardHeader>
                        <CardContent className="text-xs text-muted-foreground">{summary.total_spans} total spans captured</CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Avg Duration</CardDescription>
                            <CardTitle className="text-2xl font-bold tabular-nums">{summary.avg_duration_ms} ms</CardTitle>
                        </CardHeader>
                        <CardContent className="text-xs text-muted-foreground">End-to-end request time</CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>P95 Latency</CardDescription>
                            <CardTitle className="text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">{summary.p95_duration_ms} ms</CardTitle>
                        </CardHeader>
                        <CardContent className="text-xs text-muted-foreground">95th percentile response</CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Slow Requests (≥200ms)</CardDescription>
                            <CardTitle className="text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">{summary.slow_traces}</CardTitle>
                        </CardHeader>
                        <CardContent className="text-xs text-muted-foreground">Potential bottleneck traces</CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Failed Traces</CardDescription>
                            <CardTitle className="text-2xl font-bold text-rose-600 tabular-nums dark:text-rose-400">{summary.error_traces}</CardTitle>
                        </CardHeader>
                        <CardContent className="text-xs text-muted-foreground">4xx / 5xx & exceptions</CardContent>
                    </Card>
                </div>

                {/* Filter Toolbar */}
                <Card>
                    <CardContent className="pt-6">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilters({ page: 1 });
                            }}
                            className="flex flex-col gap-3 md:flex-row md:items-center"
                        >
                            <div className="relative flex-1">
                                <SearchIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari Trace ID, path, route name, atau error..." className="pl-9" />
                            </div>

                            <Select
                                value={service}
                                onValueChange={(value) => {
                                    setService(value);
                                    applyFilters({ service: value === 'all' ? undefined : value, page: 1 });
                                }}
                            >
                                <SelectTrigger className="w-full md:w-40">
                                    <SelectValue placeholder="Service" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Services</SelectItem>
                                    <SelectItem value="gateway">gateway</SelectItem>
                                    <SelectItem value="api-v1">api-v1</SelectItem>
                                    <SelectItem value="sso-oauth">sso-oauth</SelectItem>
                                    <SelectItem value="web-app">web-app</SelectItem>
                                </SelectContent>
                            </Select>

                            <Select
                                value={method}
                                onValueChange={(value) => {
                                    setMethod(value);
                                    applyFilters({ method: value === 'all' ? undefined : value, page: 1 });
                                }}
                            >
                                <SelectTrigger className="w-full md:w-32">
                                    <SelectValue placeholder="Method" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Methods</SelectItem>
                                    <SelectItem value="GET">GET</SelectItem>
                                    <SelectItem value="POST">POST</SelectItem>
                                    <SelectItem value="PUT">PUT</SelectItem>
                                    <SelectItem value="PATCH">PATCH</SelectItem>
                                    <SelectItem value="DELETE">DELETE</SelectItem>
                                </SelectContent>
                            </Select>

                            <Select
                                value={status}
                                onValueChange={(value) => {
                                    setStatus(value);
                                    applyFilters({ status: value === 'all' ? undefined : value, page: 1 });
                                }}
                            >
                                <SelectTrigger className="w-full md:w-40">
                                    <SelectValue placeholder="Filter Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Traces</SelectItem>
                                    <SelectItem value="errors">Errors Only</SelectItem>
                                    <SelectItem value="slow">Slow (≥200ms)</SelectItem>
                                    <SelectItem value="2xx">2xx Success</SelectItem>
                                    <SelectItem value="4xx">4xx Client Errors</SelectItem>
                                    <SelectItem value="5xx">5xx Server Errors</SelectItem>
                                </SelectContent>
                            </Select>

                            <Button type="submit" size="sm">
                                Filter
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Traces Table */}
                <Card className="overflow-hidden">
                    <div tabIndex={0} role="region" aria-label="Distributed traces table" className="max-h-[620px] overflow-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead className="sticky top-0 z-10 border-b bg-muted/95 backdrop-blur">
                                <tr className="text-xs font-semibold text-muted-foreground">
                                    <th className="px-4 py-3">Trace ID</th>
                                    <th className="px-4 py-3">Request / Transaction</th>
                                    <th className="px-4 py-3">Service</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Spans</th>
                                    <th className="px-4 py-3 text-right">Duration</th>
                                    <th className="px-4 py-3">Timestamp</th>
                                    <th className="px-4 py-3 text-right">Waterfall</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {traces.data.length > 0 ? (
                                    traces.data.map((trace) => (
                                        <tr key={trace.id} className="transition-colors hover:bg-muted/40">
                                            <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                                                <div className="flex items-center gap-1">
                                                    <span className="text-muted-foreground">{trace.trace_id.slice(0, 12)}…</span>
                                                    <CopyButton text={trace.trace_id} label="" className="h-6 px-1.5 text-[10px]" />
                                                </div>
                                            </td>
                                            <td className="max-w-md px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="outline" className="font-mono text-[10px] font-bold">
                                                        {trace.method}
                                                    </Badge>
                                                    <span className="truncate font-mono text-xs font-medium text-foreground">{trace.path}</span>
                                                </div>
                                                {trace.route_name && <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">{trace.route_name}</div>}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge variant="secondary" className="font-mono text-[11px]">
                                                    {trace.service_name}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant="outline"
                                                    className={
                                                        trace.is_error
                                                            ? 'border-rose-500/30 bg-rose-500/10 font-mono text-xs text-rose-600 dark:text-rose-400'
                                                            : 'border-emerald-500/30 bg-emerald-500/10 font-mono text-xs text-emerald-600 dark:text-emerald-400'
                                                    }
                                                >
                                                    {trace.status_code}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-muted-foreground">
                                                <div className="flex items-center gap-2">
                                                    <span>{trace.spans_count ?? 0}</span>
                                                    <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                                                        <DatabaseIcon className="h-3 w-3" />
                                                        {trace.sql_count}
                                                    </span>
                                                    {trace.http_client_count > 0 && (
                                                        <span className="inline-flex items-center gap-0.5 text-cyan-600 dark:text-cyan-400">
                                                            <GlobeIcon className="h-3 w-3" />
                                                            {trace.http_client_count}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono text-xs font-semibold whitespace-nowrap tabular-nums">
                                                <span className={trace.duration_ms >= 200 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}>{trace.duration_ms} ms</span>
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-muted-foreground">{trace.started_at}</td>
                                            <td className="px-4 py-3 text-right">
                                                <Button variant="ghost" size="sm" onClick={() => setSelectedTraceId(trace.id)}>
                                                    <LayersIcon className="mr-1 h-3.5 w-3.5 text-primary" />
                                                    Inspect
                                                </Button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-12 text-center text-sm text-muted-foreground">
                                            Belum ada distributed trace yang tercatat. Setiap request ke aplikasi atau API gateway otomatis terekam di sini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination data={traces} itemName="traces" />
                </Card>
            </div>
        </>
    );
}
