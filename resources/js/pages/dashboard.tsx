import { Head, Link } from '@inertiajs/react';
import { FileCodeIcon, GlobeIcon, HistoryIcon, LayersIcon, SendIcon, ServerIcon, TrendingUpIcon } from 'lucide-react';
import { CopyButton } from '@/components/copy-button';
import { EvaStatTile } from '@/components/evangelion/sync/stat-tile';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { dashboard, sandbox } from '@/routes';
import { logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { index as masterUrlsIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { index as schemasIndex } from '@/actions/App/Http/Controllers/SchemaPayloadController';

type DashboardStats = {
    total_master_urls: number;
    total_item_shorts: number;
    active_item_shorts: number;
    total_schemas: number;
    validated_schemas: number;
    total_requests: number;
    today_requests: number;
    success_rate: number;
    avg_duration_ms: number;
    schema_hits: number;
    direct_hits: number;
};

type TrafficDay = {
    date: string;
    label: string;
    dayName: string;
    total: number;
    success: number;
    errors: number;
};

type RecentLog = {
    id: number;
    item_short_id: number | null;
    short_name: string | null;
    short_url: string;
    sub_path: string | null;
    http_method: string;
    request_path: string;
    response_status: number | null;
    duration_ms: number | null;
    has_schema: boolean;
    accessed_at: string | null;
};

type TopItemShort = {
    id: number;
    short_name: string;
    short_url: string;
    master_name: string | null;
    target_url: string | null;
    total_logs: number;
    total_schemas: number;
    expired_at: string | null;
    is_expired: boolean;
};

type Props = {
    stats: DashboardStats;
    trafficDays: TrafficDay[];
    recentLogs: RecentLog[];
    topItemShorts: TopItemShort[];
};

function MethodBadge({ method }: { method: string }) {
    const m = method.toUpperCase();
    const variant = m === 'GET' ? 'blue' : m === 'POST' ? 'mint' : m === 'DELETE' ? 'emergency' : undefined;

    return (
        <span className="eu-badge" data-variant={variant}>
            {m}
        </span>
    );
}

function StatusBadge({ status }: { status: number | null }) {
    if (!status) {
        return <span className="eu-badge">UNKNOWN</span>;
    }

    if (status >= 200 && status < 300) {
        return (
            <span className="eu-badge" data-variant="mint">
                {status} OK
            </span>
        );
    }

    if (status >= 400 && status < 500) {
        return <span className="eu-badge">{status} CLIENT ERR</span>;
    }

    return (
        <span className="eu-badge" data-variant="emergency">
            {status} ERROR
        </span>
    );
}

export default function Dashboard({ stats, trafficDays, recentLogs, topItemShorts }: Props) {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const maxDayTraffic = Math.max(1, ...trafficDays.map((d) => d.total));
    const schemaRatio = stats.total_requests > 0 ? Math.round((stats.schema_hits / stats.total_requests) * 100) : 0;
    const directRatio = stats.total_requests > 0 ? 100 - schemaRatio : 100;

    return (
        <>
            <Head title="Dashboard" />

            <div className="flex h-full w-full flex-1 flex-col gap-6 p-4 sm:p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Hero Header & Operational Status */}
                <section
                    className="p-5 sm:p-6"
                    style={{
                        border: '1.5px solid var(--eu-border)',
                        background: 'var(--eu-surface)',
                    }}
                >
                    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                        <div className="flex max-w-2xl flex-col gap-2.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <EvaStatusPlate tone="ok" label="GATEWAY OPERATIONAL" labelJp="正常稼働" live={false} />
                                <span className="eu-badge" data-variant="blue">
                                    v1.0 READY
                                </span>
                            </div>

                            <h1 className="text-2xl font-extrabold tracking-tight uppercase sm:text-3xl" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                                API Gateway &amp; Schema Hub
                            </h1>

                            <p className="text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                Kelola proxy endpoint, amankan master token, pantau traffic secara live, dan kelola kontrak JSON Schema endpoint.
                            </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                            <Link href={sandbox().url} className="eu-btn" data-variant="primary">
                                <SendIcon className="size-4" />
                                Buka Sandbox Tester
                            </Link>
                            <Link href={schemasIndex().url} className="eu-btn" data-variant="nominal">
                                <FileCodeIcon className="size-4" />
                                Kelola Endpoint Schema
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Stat Metric Cards Grid */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <EvaStatTile
                        label="TOTAL TRAFFIC"
                        labelJp="通信量"
                        value={stats.total_requests.toLocaleString('id-ID')}
                        unit="REQ"
                        caption={`Hari ini: ${stats.today_requests} · ${stats.success_rate}% Sukses`}
                        tone="ok"
                    />
                    <EvaStatTile
                        label="SHORT URLS"
                        labelJp="短縮URL"
                        value={stats.active_item_shorts}
                        unit={`/ ${stats.total_item_shorts}`}
                        caption={`Master Backend: ${stats.total_master_urls}`}
                        tone="default"
                    />
                    <EvaStatTile label="SCHEMA CONTRACTS" labelJp="構造" value={stats.total_schemas} unit="DRAFT-07" caption={`${stats.validated_schemas} Tervalidasi`} tone="ok" />
                    <EvaStatTile
                        label="AVG LATENCY"
                        labelJp="遅延"
                        value={stats.avg_duration_ms}
                        unit="MS"
                        caption={`Schema: ${stats.schema_hits} · Direct: ${stats.direct_hits}`}
                        tone={stats.avg_duration_ms > 1000 ? 'warn' : 'default'}
                    />
                </section>

                {/* Middle Grid: 7-Day Traffic Activity & Mode Distribution */}
                <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    {/* Traffic 7-Day Visualizer (8 cols) */}
                    <div className="flex flex-col gap-5 p-5 sm:p-6 lg:col-span-8" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4" style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                            <div>
                                <h3 className="flex items-center gap-2 text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                    <TrendingUpIcon className="size-4" />
                                    Aktivitas Request 7 Hari Terakhir
                                </h3>
                                <p className="mt-0.5 text-xs" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                    Volume request gateway harian beserta distribusi status respon
                                </p>
                            </div>
                            <span className="eu-badge" data-variant="blue">
                                Total 7 Hari: {trafficDays.reduce((acc, d) => acc + d.total, 0)} hit
                            </span>
                        </div>

                        {/* Bar Chart Visualizer */}
                        <div className="pt-2">
                            <div className="grid h-48 grid-cols-7 items-end gap-2 pb-3 sm:gap-4" style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                                {trafficDays.map((day, idx) => {
                                    const heightPercent = day.total > 0 ? Math.max(12, Math.round((day.total / maxDayTraffic) * 100)) : 6;

                                    return (
                                        <div key={idx} className="group flex h-full flex-col items-center justify-end gap-2">
                                            <div className="text-[11px] font-semibold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-ink)' }}>
                                                {day.total}
                                            </div>
                                            <div
                                                className="relative flex w-full flex-col justify-end overflow-hidden"
                                                style={{
                                                    height: `${heightPercent}%`,
                                                    background: 'var(--eu-surface-2)',
                                                    border: '1px solid var(--eu-border-soft)',
                                                }}
                                            >
                                                <div
                                                    className="w-full transition-all"
                                                    style={{
                                                        height: `${day.total > 0 ? (day.success / day.total) * 100 : 0}%`,
                                                        background: 'var(--eu-mint)',
                                                    }}
                                                    title={`${day.success} request berhasil (2xx)`}
                                                />
                                                {day.errors > 0 && (
                                                    <div
                                                        className="w-full transition-all"
                                                        style={{
                                                            height: `${(day.errors / day.total) * 100}%`,
                                                            background: 'var(--eu-alert)',
                                                        }}
                                                        title={`${day.errors} request error`}
                                                    />
                                                )}
                                            </div>
                                            <div className="text-center">
                                                <div className="text-[11px] font-semibold uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                                    {day.dayName}
                                                </div>
                                                <div className="text-[9px]" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                    {day.label}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="flex items-center justify-center gap-6 pt-3 text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                <div className="flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5" style={{ background: 'var(--eu-mint)' }} />
                                    <span>Sukses (2xx)</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5" style={{ background: 'var(--eu-alert)' }} />
                                    <span>Error (4xx / 5xx)</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Schema vs Direct Distribution (4 cols) */}
                    <div className="flex h-full flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-4" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div>
                            <h3 className="flex items-center gap-2 text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                <LayersIcon className="size-4" />
                                Distribusi Schema Gateway
                            </h3>
                            <p className="mt-0.5 text-xs" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                Perbandingan request yang terhubung ke Schema vs Direct Proxy
                            </p>
                        </div>

                        {/* Ratio Bar */}
                        <div className="flex flex-col gap-3 py-2">
                            <div className="flex items-center justify-between text-xs font-semibold" style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                <span className="flex items-center gap-1" style={{ color: 'var(--eu-mint)' }}>
                                    <LayersIcon className="size-3.5" />
                                    Schema ({schemaRatio}%)
                                </span>
                                <span className="flex items-center gap-1" style={{ color: 'var(--eu-blue)' }}>
                                    <ServerIcon className="size-3.5" />
                                    Direct ({directRatio}%)
                                </span>
                            </div>

                            <div className="flex h-3 w-full overflow-hidden" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                <div className="h-full transition-all" style={{ width: `${schemaRatio}%`, background: 'var(--eu-mint)' }} title={`Schema Matched: ${stats.schema_hits} hits`} />
                                <div className="h-full transition-all" style={{ width: `${directRatio}%`, background: 'var(--eu-blue)' }} title={`Direct Proxy: ${stats.direct_hits} hits`} />
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <div className="p-3 text-center" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                    <div className="text-xl font-bold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-mint)' }}>
                                        {stats.schema_hits}
                                    </div>
                                    <div className="mt-0.5 text-[11px] tracking-wider uppercase" style={{ color: 'var(--eu-muted)' }}>
                                        Schema Hits
                                    </div>
                                </div>
                                <div className="p-3 text-center" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                    <div className="text-xl font-bold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-blue)' }}>
                                        {stats.direct_hits}
                                    </div>
                                    <div className="mt-0.5 text-[11px] tracking-wider uppercase" style={{ color: 'var(--eu-muted)' }}>
                                        Direct Hits
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="pt-3" style={{ borderTop: '1px solid var(--eu-border-soft)' }}>
                            <Link href={schemasIndex().url} className="eu-btn w-full justify-center" data-variant="nominal">
                                <FileCodeIcon className="size-3.5" />
                                Kelola Endpoint Schema &rarr;
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Bottom Section: Active Endpoints & Recent Logs */}
                <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    {/* Left: Top Active Endpoints (6 cols) */}
                    <div className="flex flex-col overflow-hidden lg:col-span-6" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="flex flex-wrap items-center justify-between gap-2 p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                            <div>
                                <h3 className="flex items-center gap-2 text-sm font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                    <GlobeIcon className="size-4" />
                                    Endpoint Gateway Aktif
                                </h3>
                                <p className="mt-0.5 text-xs" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                    Daftar short URL yang siap menerima request
                                </p>
                            </div>
                            <Link href={masterUrlsIndex().url} className="eu-btn">
                                Kelola Master &rarr;
                            </Link>
                        </div>

                        <div>
                            {topItemShorts.length > 0 ? (
                                topItemShorts.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between gap-3 p-4" style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                                        <div className="flex min-w-0 flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <span className="truncate text-xs font-bold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                                    /{item.short_url}
                                                </span>
                                                <CopyButton text={`${origin}/${item.short_url}`} label="Salin URL" />
                                            </div>
                                            <div className="truncate text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                {item.short_name} &bull; Target:{' '}
                                                <span className="text-[11px]" style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                                    {item.target_url || item.master_name}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <Link href={sandbox().url} className="eu-btn">
                                                <SendIcon className="size-3" />
                                                Test
                                            </Link>
                                            <Link href={itemLogs(item.id).url} className="eu-btn" aria-label={`Logs for ${item.short_name}`}>
                                                <HistoryIcon className="size-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center text-xs" style={{ color: 'var(--eu-muted)' }}>
                                    Belum ada Short URL yang dibuat. Silakan buat di menu Master URLs.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Live Recent Request Logs (6 cols) */}
                    <div className="flex flex-col overflow-hidden lg:col-span-6" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="flex flex-wrap items-center justify-between gap-2 p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                            <div>
                                <h3 className="flex items-center gap-2 text-sm font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                    <HistoryIcon className="size-4" />
                                    Traffic Gateway Terkini
                                </h3>
                                <p className="mt-0.5 text-xs" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                    Log akses request yang baru saja masuk
                                </p>
                            </div>
                            <span className="eu-badge" data-variant="mint">
                                LIVE STREAM
                            </span>
                        </div>

                        <div>
                            {recentLogs.length > 0 ? (
                                recentLogs.map((log) => (
                                    <div key={log.id} className="flex items-center justify-between gap-3 p-3.5" style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <MethodBadge method={log.http_method} />
                                            <div className="flex min-w-0 flex-col">
                                                <span className="truncate text-xs font-semibold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-ink)' }}>
                                                    /{log.request_path || log.short_url}
                                                </span>
                                                <div className="flex items-center gap-2 text-[10px]" style={{ color: 'var(--eu-muted)' }}>
                                                    {log.has_schema ? (
                                                        <span className="flex items-center gap-0.5 font-semibold" style={{ color: 'var(--eu-mint)' }}>
                                                            <LayersIcon className="size-2.5" />
                                                            Schema Matched
                                                        </span>
                                                    ) : (
                                                        <span className="font-medium" style={{ color: 'var(--eu-blue)' }}>
                                                            Direct Proxy
                                                        </span>
                                                    )}
                                                    {log.duration_ms !== null && <span style={{ fontFamily: 'var(--eva-mono), monospace' }}>&bull; {log.duration_ms} ms</span>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <StatusBadge status={log.response_status} />
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center text-xs" style={{ color: 'var(--eu-muted)' }}>
                                    Belum ada log request yang terekam. Buka Sandbox untuk mengirim request pengujian.
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
