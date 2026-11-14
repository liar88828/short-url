import { Head, Link } from '@inertiajs/react';
import { dashboard, sandbox } from '@/routes';
import { index as masterUrlsIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { index as schemasIndex } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import { ActivityIcon, FileCodeIcon, GlobeIcon, HistoryIcon, LayersIcon, SendIcon, ServerIcon, TrendingUpIcon, ZapIcon } from 'lucide-react';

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
    const colors: Record<string, string> = {
        GET: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
        POST: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
        PUT: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
        PATCH: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
        DELETE: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    };

    return <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${colors[m] ?? 'border-border bg-muted text-muted-foreground'}`}>{m}</span>;
}

function StatusBadge({ status }: { status: number | null }) {
    if (!status) {
        return (
            <Badge variant="outline" className="text-[10px]">
                Unknown
            </Badge>
        );
    }

    if (status >= 200 && status < 300) {
        return (
            <span className="inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                {status} OK
            </span>
        );
    }

    if (status >= 400 && status < 500) {
        return (
            <span className="inline-flex items-center rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                {status} Client Error
            </span>
        );
    }

    return (
        <span className="inline-flex items-center rounded-full border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-600 dark:text-rose-400">
            {status} Error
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
            <div className="flex h-full w-full flex-1 flex-col gap-6 p-4">
                {/* Hero Header & Operational Status */}
                <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/5 via-background to-muted/40 p-6 shadow-xs sm:p-8">
                    <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
                        <div className="flex max-w-2xl flex-col gap-2">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 shadow-xs dark:text-emerald-400">
                                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                                    Gateway Operational
                                </span>
                                <span className="font-mono text-xs text-muted-foreground">v1.0 Ready</span>
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">API Gateway &amp; Schema Hub</h1>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                Kelola proxy endpoint, amankan master token, pantau traffic secara live, dan kelola kontrak JSON Schema endpoint.
                            </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-3">
                            <Button asChild className="font-semibold shadow-xs">
                                <Link href={sandbox().url}>
                                    <SendIcon className="mr-2 h-4 w-4" />
                                    Buka Sandbox Tester
                                </Link>
                            </Button>
                            <Button variant="outline" asChild className="bg-background font-medium shadow-xs">
                                <Link href={schemasIndex().url}>
                                    <FileCodeIcon className="mr-2 h-4 w-4 text-emerald-500" />
                                    Kelola Endpoint Schema
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Stat Metric Cards Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {/* Card 1: Traffic & Requests */}
                    <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-xs transition-all hover:border-primary/40">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Total Traffic Gateway</span>
                            <div className="rounded-lg bg-blue-500/10 p-2 text-blue-600 dark:text-blue-400">
                                <ActivityIcon className="h-4 w-4" />
                            </div>
                        </div>
                        <div>
                            <div className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{stats.total_requests.toLocaleString('id-ID')}</div>
                            <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                                <span>
                                    Hari ini: <strong className="font-mono text-foreground">{stats.today_requests}</strong>
                                </span>
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">{stats.success_rate}% Sukses</span>
                            </div>
                        </div>
                    </div>

                    {/* Card 2: Short URLs & Endpoints */}
                    <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-xs transition-all hover:border-primary/40">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Short URL Endpoints</span>
                            <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
                                <GlobeIcon className="h-4 w-4" />
                            </div>
                        </div>
                        <div>
                            <div className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {stats.active_item_shorts}
                                <span className="ml-1 text-xs font-normal text-muted-foreground">/ {stats.total_item_shorts} Total</span>
                            </div>
                            <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                                <span>
                                    Master Backend: <strong className="text-foreground">{stats.total_master_urls}</strong>
                                </span>
                                <Link href={masterUrlsIndex().url} className="inline-flex items-center font-medium text-primary hover:underline">
                                    Lihat Semua &rarr;
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Card 3: JSON Schemas */}
                    <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-xs transition-all hover:border-primary/40">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Schema Contracts</span>
                            <div className="rounded-lg bg-purple-500/10 p-2 text-purple-600 dark:text-purple-400">
                                <FileCodeIcon className="h-4 w-4" />
                            </div>
                        </div>
                        <div>
                            <div className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{stats.total_schemas}</div>
                            <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                                <span className="font-medium text-emerald-600 dark:text-emerald-400">{stats.validated_schemas} Tervalidasi</span>
                                <span>Draft-07</span>
                            </div>
                        </div>
                    </div>

                    {/* Card 4: Average Latency */}
                    <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-xs transition-all hover:border-primary/40">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Rata-rata Latensi</span>
                            <div className="rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400">
                                <ZapIcon className="h-4 w-4" />
                            </div>
                        </div>
                        <div>
                            <div className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {stats.avg_duration_ms} <span className="text-sm font-normal text-muted-foreground">ms</span>
                            </div>
                            <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                                <span>
                                    Schema: <strong>{stats.schema_hits}</strong>
                                </span>
                                <span>
                                    Direct: <strong>{stats.direct_hits}</strong>
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Middle Grid: 7-Day Traffic Activity & Mode Distribution */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    {/* Traffic 7-Day Visualizer (8 cols) */}
                    <div className="flex flex-col gap-5 rounded-xl border bg-card p-5 shadow-xs sm:p-6 lg:col-span-8">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4">
                            <div>
                                <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                                    <TrendingUpIcon className="h-4 w-4 text-primary" />
                                    Aktivitas Request 7 Hari Terakhir
                                </h3>
                                <p className="mt-0.5 text-xs text-muted-foreground">Volume request gateway harian beserta distribusi status respon</p>
                            </div>
                            <Badge variant="outline" className="font-mono text-xs">
                                Total 7 Hari: {trafficDays.reduce((acc, d) => acc + d.total, 0)} hit
                            </Badge>
                        </div>

                        {/* Bar Chart Visualizer */}
                        <div className="pt-2">
                            <div className="grid h-48 grid-cols-7 items-end gap-2 border-b border-border/60 pb-3 sm:gap-4">
                                {trafficDays.map((day, idx) => {
                                    const heightPercent = day.total > 0 ? Math.max(12, Math.round((day.total / maxDayTraffic) * 100)) : 6;

                                    return (
                                        <div key={idx} className="group flex h-full flex-col items-center justify-end gap-2">
                                            <div className="font-mono text-[11px] font-semibold text-muted-foreground group-hover:text-foreground">{day.total}</div>
                                            <div
                                                className="relative flex w-full flex-col justify-end overflow-hidden rounded-t-md bg-muted/60"
                                                style={{
                                                    height: `${heightPercent}%`,
                                                }}
                                            >
                                                <div
                                                    className="w-full bg-primary/80 transition-all group-hover:bg-primary"
                                                    style={{
                                                        height: `${day.total > 0 ? (day.success / day.total) * 100 : 0}%`,
                                                    }}
                                                    title={`${day.success} request berhasil (2xx)`}
                                                />
                                                {day.errors > 0 && (
                                                    <div
                                                        className="w-full bg-rose-500/80 transition-all group-hover:bg-rose-500"
                                                        style={{
                                                            height: `${(day.errors / day.total) * 100}%`,
                                                        }}
                                                        title={`${day.errors} request error`}
                                                    />
                                                )}
                                            </div>
                                            <div className="text-center">
                                                <div className="text-[11px] font-semibold text-foreground">{day.dayName}</div>
                                                <div className="font-mono text-[9px] text-muted-foreground">{day.label}</div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="flex items-center justify-center gap-6 pt-3 text-xs text-muted-foreground">
                                <div className="flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded bg-primary" />
                                    <span>Sukses (2xx)</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded bg-rose-500" />
                                    <span>Error (4xx / 5xx)</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Schema vs Direct Distribution (4 cols) */}
                    <div className="flex h-full flex-col justify-between gap-5 rounded-xl border bg-card p-5 shadow-xs sm:p-6 lg:col-span-4">
                        <div>
                            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                                <LayersIcon className="h-4 w-4 text-primary" />
                                Distribusi Schema Gateway
                            </h3>
                            <p className="mt-0.5 text-xs text-muted-foreground">Perbandingan request yang terhubung ke Schema vs Direct Proxy</p>
                        </div>

                        {/* Ratio Bar */}
                        <div className="flex flex-col gap-3 py-2">
                            <div className="flex items-center justify-between text-xs font-semibold">
                                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                    <LayersIcon className="h-3.5 w-3.5" />
                                    Schema Matched ({schemaRatio}%)
                                </span>
                                <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                                    <ServerIcon className="h-3.5 w-3.5" />
                                    Direct Proxy ({directRatio}%)
                                </span>
                            </div>

                            <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted shadow-inner">
                                <div className="h-full bg-emerald-500 transition-all" style={{ width: `${schemaRatio}%` }} title={`Schema Matched: ${stats.schema_hits} hits`} />
                                <div className="h-full bg-blue-500 transition-all" style={{ width: `${directRatio}%` }} title={`Direct Proxy: ${stats.direct_hits} hits`} />
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-center">
                                    <div className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">{stats.schema_hits}</div>
                                    <div className="mt-0.5 text-[11px] text-muted-foreground">Schema Hits</div>
                                </div>
                                <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-3 text-center">
                                    <div className="font-mono text-xl font-bold text-blue-600 dark:text-blue-400">{stats.direct_hits}</div>
                                    <div className="mt-0.5 text-[11px] text-muted-foreground">Direct Hits</div>
                                </div>
                            </div>
                        </div>

                        <div className="border-t pt-3">
                            <Button variant="outline" size="sm" asChild className="w-full text-xs font-medium">
                                <Link href={schemasIndex().url}>
                                    <FileCodeIcon className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                                    Kelola Endpoint Schema &rarr;
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Bottom Section: Active Endpoints & Recent Logs */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    {/* Left: Top Active Endpoints (6 cols) */}
                    <div className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs lg:col-span-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-5">
                            <div>
                                <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <GlobeIcon className="h-4 w-4 text-primary" />
                                    Endpoint Gateway Aktif
                                </h3>
                                <p className="mt-0.5 text-xs text-muted-foreground">Daftar short URL yang siap menerima request</p>
                            </div>
                            <Button variant="ghost" size="sm" asChild className="h-7 text-xs font-semibold text-primary">
                                <Link href={masterUrlsIndex().url}>Kelola Master &rarr;</Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border">
                            {topItemShorts.length > 0 ? (
                                topItemShorts.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-muted/30">
                                        <div className="flex min-w-0 flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <span className="truncate font-mono text-xs font-bold text-primary">/{item.short_url}</span>
                                                <CopyButton text={`${origin}/${item.short_url}`} label="Salin URL" />
                                            </div>
                                            <div className="truncate text-xs text-muted-foreground">
                                                {item.short_name} &bull; Target: <span className="font-mono text-[11px]">{item.target_url || item.master_name}</span>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <Button variant="outline" size="sm" asChild className="h-7 text-xs">
                                                <Link href={sandbox().url}>
                                                    <SendIcon className="mr-1 h-3 w-3" />
                                                    Test
                                                </Link>
                                            </Button>
                                            <Button variant="ghost" size="sm" asChild className="h-7 text-xs text-muted-foreground">
                                                <Link href={itemLogs(item.id).url}>
                                                    <HistoryIcon className="h-3.5 w-3.5" />
                                                </Link>
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center text-xs text-muted-foreground">Belum ada Short URL yang dibuat. Silakan buat di menu Master URLs.</div>
                            )}
                        </div>
                    </div>

                    {/* Right: Live Recent Request Logs (6 cols) */}
                    <div className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs lg:col-span-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-5">
                            <div>
                                <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <HistoryIcon className="h-4 w-4 text-primary" />
                                    Traffic Gateway Terkini
                                </h3>
                                <p className="mt-0.5 text-xs text-muted-foreground">Log akses request yang baru saja masuk</p>
                            </div>
                            <Badge variant="outline" className="font-mono text-[11px]">
                                Live Stream
                            </Badge>
                        </div>

                        <div className="divide-y divide-border">
                            {recentLogs.length > 0 ? (
                                recentLogs.map((log) => (
                                    <div key={log.id} className="flex items-center justify-between gap-3 p-3.5 transition-colors hover:bg-muted/30">
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <MethodBadge method={log.http_method} />
                                            <div className="flex min-w-0 flex-col">
                                                <span className="truncate font-mono text-xs font-semibold text-foreground">/{log.request_path || log.short_url}</span>
                                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                                                    {log.has_schema ? (
                                                        <span className="flex items-center gap-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                                                            <LayersIcon className="h-2.5 w-2.5" />
                                                            Schema Matched
                                                        </span>
                                                    ) : (
                                                        <span className="font-medium text-blue-600 dark:text-blue-400">Direct Proxy</span>
                                                    )}
                                                    {log.duration_ms !== null && <span>&bull; {log.duration_ms} ms</span>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <StatusBadge status={log.response_status} />
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center text-xs text-muted-foreground">Belum ada log request yang terekam. Buka Sandbox untuk mengirim request pengujian.</div>
                            )}
                        </div>
                    </div>
                </div>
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
