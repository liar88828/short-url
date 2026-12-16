import { Head, router } from '@inertiajs/react';
import { DatabaseIcon, GlobeIcon, LayersIcon, RefreshCwIcon, SearchIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { clear, index } from '@/actions/App/Http/Controllers/ObservabilityTracesController';
import { CopyButton } from '@/components/copy-button';
import { playSfx } from '@/components/evangelion/sfx';
import { EvaStatTile } from '@/components/evangelion/sync/stat-tile';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { Pagination } from '@/components/pagination';
import { EvaSelect, EvaSelectContent, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { EvaSwitch } from '@/components/evangelion/switch';
import type { PaginatedData } from '@/types';
import { TraceWaterfallModal } from './trace-waterfall-modal';
import type { RequestTraceRow } from './trace-waterfall-modal';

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

        playSfx('alert');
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

            <div className="flex flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="SPAN WATERFALL" labelJp="分散追跡" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                OBSERVABILITY // TRACES
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            Distributed Traces
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Captures request execution paths across middleware, controllers, SQL queries, and upstream HTTP calls to pinpoint bottlenecks.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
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
                        <button type="button" className="eu-btn" data-variant="emergency" onClick={handleClearTraces}>
                            <Trash2Icon className="size-3.5" />
                            Clear Traces
                        </button>
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    <EvaStatTile
                        label="TOTAL TRACES"
                        labelJp="総追跡"
                        value={summary.total_traces}
                        unit="TRACES"
                        caption={`${summary.total_spans} total spans captured`}
                        tone="default"
                        border={true}
                    />
                    <EvaStatTile label="AVG DURATION" labelJp="平均時間" value={summary.avg_duration_ms} unit="MS" caption="End-to-end request time" tone="default" border={true} />
                    <EvaStatTile
                        label="P95 LATENCY"
                        labelJp="95%遅延"
                        value={summary.p95_duration_ms}
                        unit="MS"
                        caption="95th percentile response"
                        tone={summary.p95_duration_ms >= 200 ? 'warn' : 'default'}
                        border={true}
                    />
                    <EvaStatTile
                        label="SLOW REQUESTS"
                        labelJp="遅延超過"
                        value={summary.slow_traces}
                        unit="≥200MS"
                        caption="Potential bottleneck traces"
                        tone={summary.slow_traces > 0 ? 'warn' : 'ok'}
                        border={true}
                    />
                    <EvaStatTile
                        label="FAILED TRACES"
                        labelJp="異常"
                        value={summary.error_traces}
                        unit="ERR"
                        caption="4xx / 5xx & exceptions"
                        tone={summary.error_traces > 0 ? 'alert' : 'ok'}
                        border={true}
                    />
                </div>

                {/* Filter Toolbar */}
                <div className="p-4" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters({ page: 1 });
                        }}
                        className="flex flex-col gap-3 md:flex-row md:items-center"
                    >
                        <div className="relative flex-1">
                            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" style={{ color: 'var(--eu-muted)' }} />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari Trace ID, path, route name, atau error..."
                                className="eu-input h-9 w-full pr-3 pl-9 text-xs"
                            />
                        </div>

                        <EvaSelect
                            value={service}
                            onValueChange={(value) => {
                                playSfx('select');
                                setService(value);
                                applyFilters({ service: value === 'all' ? undefined : value, page: 1 });
                            }}
                        >
                            <EvaSelectTrigger className="w-full md:w-40">
                                <EvaSelectValue placeholder="Service" />
                            </EvaSelectTrigger>
                            <EvaSelectContent>
                                <EvaSelectItem value="all">All Services</EvaSelectItem>
                                <EvaSelectItem value="gateway">gateway</EvaSelectItem>
                                <EvaSelectItem value="api-v1">api-v1</EvaSelectItem>
                                <EvaSelectItem value="sso-oauth">sso-oauth</EvaSelectItem>
                                <EvaSelectItem value="web-app">web-app</EvaSelectItem>
                            </EvaSelectContent>
                        </EvaSelect>

                        <EvaSelect
                            value={method}
                            onValueChange={(value) => {
                                playSfx('select');
                                setMethod(value);
                                applyFilters({ method: value === 'all' ? undefined : value, page: 1 });
                            }}
                        >
                            <EvaSelectTrigger className="w-full md:w-32">
                                <EvaSelectValue placeholder="Method" />
                            </EvaSelectTrigger>
                            <EvaSelectContent>
                                <EvaSelectItem value="all">All Methods</EvaSelectItem>
                                <EvaSelectItem value="GET">GET</EvaSelectItem>
                                <EvaSelectItem value="POST">POST</EvaSelectItem>
                                <EvaSelectItem value="PUT">PUT</EvaSelectItem>
                                <EvaSelectItem value="PATCH">PATCH</EvaSelectItem>
                                <EvaSelectItem value="DELETE">DELETE</EvaSelectItem>
                            </EvaSelectContent>
                        </EvaSelect>

                        <EvaSelect
                            value={status}
                            onValueChange={(value) => {
                                playSfx('select');
                                setStatus(value);
                                applyFilters({ status: value === 'all' ? undefined : value, page: 1 });
                            }}
                        >
                            <EvaSelectTrigger className="w-full md:w-40">
                                <EvaSelectValue placeholder="Filter Status" />
                            </EvaSelectTrigger>
                            <EvaSelectContent>
                                <EvaSelectItem value="all">All Traces</EvaSelectItem>
                                <EvaSelectItem value="errors">Errors Only</EvaSelectItem>
                                <EvaSelectItem value="slow">Slow (≥200ms)</EvaSelectItem>
                                <EvaSelectItem value="2xx">2xx Success</EvaSelectItem>
                                <EvaSelectItem value="4xx">4xx Client Errors</EvaSelectItem>
                                <EvaSelectItem value="5xx">5xx Server Errors</EvaSelectItem>
                            </EvaSelectContent>
                        </EvaSelect>

                        <button type="submit" className="eu-btn" data-variant="primary">
                            Filter
                        </button>
                    </form>
                </div>

                {/* Traces Table */}
                <div className="overflow-hidden" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div tabIndex={0} role="region" aria-label="Distributed traces table" className="max-h-[620px] overflow-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead
                                className="sticky top-0 z-10 font-mono text-xs tracking-wider uppercase"
                                style={{ borderBottom: '1px solid var(--eu-border)', background: 'var(--eu-surface-2)', color: 'var(--eu-muted)' }}
                            >
                                <tr>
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
                            <tbody>
                                {traces.data.length > 0 ? (
                                    traces.data.map((trace) => (
                                        <tr key={trace.id} style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                                            <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                                <div className="flex items-center gap-1">
                                                    <span style={{ color: 'var(--eu-muted)' }}>{trace.trace_id.slice(0, 12)}…</span>
                                                    <CopyButton text={trace.trace_id} label="" className="h-6 px-1.5 text-[10px]" />
                                                </div>
                                            </td>
                                            <td className="max-w-md px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="eu-badge">{trace.method}</span>
                                                    <span className="truncate text-xs font-medium" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-ink)' }}>
                                                        {trace.path}
                                                    </span>
                                                </div>
                                                {trace.route_name && (
                                                    <div className="mt-0.5 text-[11px]" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                        {trace.route_name}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="eu-badge" data-variant="blue">
                                                    {trace.service_name}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="eu-badge" data-variant={trace.is_error ? 'emergency' : 'mint'}>
                                                    {trace.status_code}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                <div className="flex items-center gap-2">
                                                    <span>{trace.spans_count ?? 0}</span>
                                                    <span className="inline-flex items-center gap-0.5" style={{ color: 'var(--eu-mint)' }}>
                                                        <DatabaseIcon className="size-3" />
                                                        {trace.sql_count}
                                                    </span>
                                                    {trace.http_client_count > 0 && (
                                                        <span className="inline-flex items-center gap-0.5" style={{ color: 'var(--eu-blue)' }}>
                                                            <GlobeIcon className="size-3" />
                                                            {trace.http_client_count}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td
                                                className="px-4 py-3 text-right text-xs font-semibold whitespace-nowrap tabular-nums"
                                                style={{
                                                    fontFamily: 'var(--eva-mono), monospace',
                                                    color: trace.duration_ms >= 200 ? 'var(--eu-accent)' : 'var(--eu-ink)',
                                                }}
                                            >
                                                {trace.duration_ms} ms
                                            </td>
                                            <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                {trace.started_at}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    type="button"
                                                    className="eu-btn"
                                                    style={{ padding: '4px 10px', fontSize: '11px' }}
                                                    onClick={() => {
                                                        playSfx('click');
                                                        setSelectedTraceId(trace.id);
                                                    }}
                                                >
                                                    <LayersIcon className="size-3.5" style={{ color: 'var(--eu-accent)' }} />
                                                    Inspect
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-12 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                            Belum ada distributed trace yang tercatat. Setiap request ke aplikasi atau API gateway otomatis terekam di sini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="p-4" style={{ borderTop: '1px solid var(--eu-border-soft)' }}>
                        <Pagination data={traces} itemName="traces" />
                    </div>
                </div>
            </div>
        </>
    );
}
