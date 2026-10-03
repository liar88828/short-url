import { Head, Link } from '@inertiajs/react';
import { dashboard, sandbox } from '@/routes';
import { index as masterUrlsIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { index as schemasIndex } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import {
    ActivityIcon,
    ArrowUpRightIcon,
    ServerIcon,
    SparklesIcon,
    LayersIcon,
    GlobeIcon,
    SendIcon,
    CheckCircle2Icon,
    ClockIcon,
    TrendingUpIcon,
    ShieldCheckIcon,
    PlusIcon,
    FileCodeIcon,
    HistoryIcon,
    ZapIcon,
} from 'lucide-react';

type DashboardStats = {
    total_master_urls: number;
    total_item_shorts: number;
    active_item_shorts: number;
    total_schemas: number;
    mock_enabled_schemas: number;
    validated_schemas: number;
    total_requests: number;
    today_requests: number;
    success_rate: number;
    avg_duration_ms: number;
    mock_hits: number;
    real_hits: number;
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
    is_mock: boolean;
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
    mock_count: number;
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

    return (
        <span
            className={`inline-flex items-center font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                colors[m] ?? 'bg-muted text-muted-foreground border-border'
            }`}
        >
            {m}
        </span>
    );
}

function StatusBadge({ status }: { status: number | null }) {
    if (!status) {
        return <Badge variant="outline" className="text-[10px]">Unknown</Badge>;
    }

    if (status >= 200 && status < 300) {
        return (
            <span className="inline-flex items-center font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                {status} OK
            </span>
        );
    }

    if (status >= 400 && status < 500) {
        return (
            <span className="inline-flex items-center font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                {status} Client Error
            </span>
        );
    }

    return (
        <span className="inline-flex items-center font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            {status} Error
        </span>
    );
}

export default function Dashboard({ stats, trafficDays, recentLogs, topItemShorts }: Props) {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const maxDayTraffic = Math.max(1, ...trafficDays.map((d) => d.total));
    const mockRatio = stats.total_requests > 0 ? Math.round((stats.mock_hits / stats.total_requests) * 100) : 0;
    const realRatio = stats.total_requests > 0 ? 100 - mockRatio : 100;

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 p-4 sm:p-6 max-w-7xl mx-auto w-full">
                {/* Hero Header & Operational Status */}
                <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/5 via-background to-muted/40 p-6 sm:p-8 shadow-xs">
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex flex-col gap-2 max-w-2xl">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-xs">
                                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                    Gateway Operational
                                </span>
                                <span className="text-xs text-muted-foreground font-mono">
                                    v1.0 Ready
                                </span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                                API Gateway &amp; Mock Sandbox Hub
                            </h1>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                Kelola proxy endpoint, amankan master token, pantau traffic secara live, dan sajikan data sintetis (mock payload) secara otomatis.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <Button asChild className="shadow-xs font-semibold">
                                <Link href={sandbox().url}>
                                    <SendIcon className="mr-2 h-4 w-4" />
                                    Buka Sandbox Tester
                                </Link>
                            </Button>
                            <Button variant="outline" asChild className="bg-background shadow-xs font-medium">
                                <Link href={schemasIndex().url}>
                                    <SparklesIcon className="mr-2 h-4 w-4 text-emerald-500" />
                                    Kelola Data Fake / Mock
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Stat Metric Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Card 1: Traffic & Requests */}
                    <div className="rounded-xl border bg-card p-5 shadow-xs flex flex-col justify-between gap-4 transition-all hover:border-primary/40">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                Total Traffic Gateway
                            </span>
                            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                <ActivityIcon className="h-4 w-4" />
                            </div>
                        </div>
                        <div>
                            <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-foreground">
                                {stats.total_requests.toLocaleString('id-ID')}
                            </div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground mt-1.5">
                                <span>Hari ini: <strong className="text-foreground font-mono">{stats.today_requests}</strong></span>
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{stats.success_rate}% Sukses</span>
                            </div>
                        </div>
                    </div>

                    {/* Card 2: Short URLs & Endpoints */}
                    <div className="rounded-xl border bg-card p-5 shadow-xs flex flex-col justify-between gap-4 transition-all hover:border-primary/40">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                Short URL Endpoints
                            </span>
                            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <GlobeIcon className="h-4 w-4" />
                            </div>
                        </div>
                        <div>
                            <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-foreground">
                                {stats.active_item_shorts}
                                <span className="text-xs font-normal text-muted-foreground ml-1">/ {stats.total_item_shorts} Total</span>
                            </div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground mt-1.5">
                                <span>Master Backend: <strong className="text-foreground">{stats.total_master_urls}</strong></span>
                                <Link href={masterUrlsIndex().url} className="text-primary hover:underline font-medium inline-flex items-center">
                                    Lihat Semua &rarr;
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Card 3: JSON Schemas & Fake Data */}
                    <div className="rounded-xl border bg-card p-5 shadow-xs flex flex-col justify-between gap-4 transition-all hover:border-primary/40">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                Schema &amp; Mock Contracts
                            </span>
                            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
                                <SparklesIcon className="h-4 w-4" />
                            </div>
                        </div>
                        <div>
                            <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-foreground">
                                {stats.total_schemas}
                            </div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground mt-1.5">
                                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                    {stats.mock_enabled_schemas} Mode Fake Aktif
                                </span>
                                <span>{stats.validated_schemas} Tervalidasi</span>
                            </div>
                        </div>
                    </div>

                    {/* Card 4: Average Latency */}
                    <div className="rounded-xl border bg-card p-5 shadow-xs flex flex-col justify-between gap-4 transition-all hover:border-primary/40">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                Rata-rata Latensi
                            </span>
                            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <ZapIcon className="h-4 w-4" />
                            </div>
                        </div>
                        <div>
                            <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-foreground">
                                {stats.avg_duration_ms} <span className="text-sm font-normal text-muted-foreground">ms</span>
                            </div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground mt-1.5">
                                <span>Mock: <strong>{stats.mock_hits}</strong></span>
                                <span>Real: <strong>{stats.real_hits}</strong></span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Middle Grid: 7-Day Traffic Activity & Mode Distribution */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Traffic 7-Day Visualizer (8 cols) */}
                    <div className="lg:col-span-8 rounded-xl border bg-card p-5 sm:p-6 shadow-xs flex flex-col gap-5">
                        <div className="flex items-center justify-between flex-wrap gap-2 border-b pb-4">
                            <div>
                                <h3 className="font-semibold text-base flex items-center gap-2 text-foreground">
                                    <TrendingUpIcon className="h-4 w-4 text-primary" />
                                    Aktivitas Request 7 Hari Terakhir
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Volume request gateway harian beserta distribusi status respon
                                </p>
                            </div>
                            <Badge variant="outline" className="text-xs font-mono">
                                Total 7 Hari: {trafficDays.reduce((acc, d) => acc + d.total, 0)} hit
                            </Badge>
                        </div>

                        {/* Bar Chart Visualizer */}
                        <div className="pt-2">
                            <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-48 border-b border-border/60 pb-3">
                                {trafficDays.map((day, idx) => {
                                    const heightPercent = day.total > 0 ? Math.max(12, Math.round((day.total / maxDayTraffic) * 100)) : 6;
                                    return (
                                        <div key={idx} className="flex flex-col items-center justify-end h-full gap-2 group">
                                            <div className="text-[11px] font-mono text-muted-foreground group-hover:text-foreground font-semibold">
                                                {day.total}
                                            </div>
                                            <div className="w-full bg-muted/60 rounded-t-md relative flex flex-col justify-end overflow-hidden" style={{ height: `${heightPercent}%` }}>
                                                <div
                                                    className="w-full bg-primary/80 group-hover:bg-primary transition-all"
                                                    style={{ height: `${day.total > 0 ? (day.success / day.total) * 100 : 0}%` }}
                                                    title={`${day.success} request berhasil (2xx)`}
                                                />
                                                {day.errors > 0 && (
                                                    <div
                                                        className="w-full bg-rose-500/80 group-hover:bg-rose-500 transition-all"
                                                        style={{ height: `${(day.errors / day.total) * 100}%` }}
                                                        title={`${day.errors} request error`}
                                                    />
                                                )}
                                            </div>
                                            <div className="text-center">
                                                <div className="text-[11px] font-semibold text-foreground">{day.dayName}</div>
                                                <div className="text-[9px] text-muted-foreground font-mono">{day.label}</div>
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

                    {/* Real vs Mock Mode Distribution (4 cols) */}
                    <div className="lg:col-span-4 rounded-xl border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-5 h-full">
                        <div>
                            <h3 className="font-semibold text-base flex items-center gap-2 text-foreground">
                                <LayersIcon className="h-4 w-4 text-primary" />
                                Mode Layanan Gateway
                            </h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Perbandingan request yang disajikan oleh Fake Mock vs Forward Real Server
                            </p>
                        </div>

                        {/* Ratio Bar */}
                        <div className="flex flex-col gap-3 py-2">
                            <div className="flex items-center justify-between text-xs font-semibold">
                                <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                    <SparklesIcon className="h-3.5 w-3.5" />
                                    Fake Mock ({mockRatio}%)
                                </span>
                                <span className="text-blue-600 dark:text-blue-400 flex items-center gap-1">
                                    <ServerIcon className="h-3.5 w-3.5" />
                                    Real Server ({realRatio}%)
                                </span>
                            </div>

                            <div className="h-3 w-full rounded-full bg-muted overflow-hidden flex shadow-inner">
                                <div
                                    className="h-full bg-emerald-500 transition-all"
                                    style={{ width: `${mockRatio}%` }}
                                    title={`Fake Mock: ${stats.mock_hits} hits`}
                                />
                                <div
                                    className="h-full bg-blue-500 transition-all"
                                    style={{ width: `${realRatio}%` }}
                                    title={`Real Server: ${stats.real_hits} hits`}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <div className="rounded-lg border bg-emerald-500/5 border-emerald-500/20 p-3 text-center">
                                    <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                                        {stats.mock_hits}
                                    </div>
                                    <div className="text-[11px] text-muted-foreground mt-0.5">Mock Hits</div>
                                </div>
                                <div className="rounded-lg border bg-blue-500/5 border-blue-500/20 p-3 text-center">
                                    <div className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400">
                                        {stats.real_hits}
                                    </div>
                                    <div className="text-[11px] text-muted-foreground mt-0.5">Real Hits</div>
                                </div>
                            </div>
                        </div>

                        <div className="pt-3 border-t">
                            <Button variant="outline" size="sm" asChild className="w-full text-xs font-medium">
                                <Link href={schemasIndex().url}>
                                    <SparklesIcon className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                                    Atur Sakelar Real / Fake Mock &rarr;
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Bottom Section: Active Endpoints & Recent Logs */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left: Top Active Endpoints (6 cols) */}
                    <div className="lg:col-span-6 rounded-xl border bg-card shadow-xs flex flex-col overflow-hidden">
                        <div className="p-5 border-b flex items-center justify-between flex-wrap gap-2">
                            <div>
                                <h3 className="font-semibold text-sm flex items-center gap-2 text-foreground">
                                    <GlobeIcon className="h-4 w-4 text-primary" />
                                    Endpoint Gateway Aktif
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Daftar short URL yang siap menerima request
                                </p>
                            </div>
                            <Button variant="ghost" size="sm" asChild className="text-xs text-primary font-semibold h-7">
                                <Link href={masterUrlsIndex().url}>
                                    Kelola Master &rarr;
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border">
                            {topItemShorts.length > 0 ? (
                                topItemShorts.map((item) => (
                                    <div key={item.id} className="p-4 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                                        <div className="flex flex-col gap-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono font-bold text-xs text-primary truncate">
                                                    /{item.short_url}
                                                </span>
                                                <CopyButton text={`${origin}/${item.short_url}`} label="Salin URL" />
                                                {item.mock_count > 0 && (
                                                    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[9px] px-1.5 py-0">
                                                        {item.mock_count} Mock
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="text-xs text-muted-foreground truncate">
                                                {item.short_name} &bull; Target: <span className="font-mono text-[11px]">{item.target_url || item.master_name}</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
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
                                <div className="p-8 text-center text-xs text-muted-foreground">
                                    Belum ada Short URL yang dibuat. Silakan buat di menu Master URLs.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Live Recent Request Logs (6 cols) */}
                    <div className="lg:col-span-6 rounded-xl border bg-card shadow-xs flex flex-col overflow-hidden">
                        <div className="p-5 border-b flex items-center justify-between flex-wrap gap-2">
                            <div>
                                <h3 className="font-semibold text-sm flex items-center gap-2 text-foreground">
                                    <HistoryIcon className="h-4 w-4 text-primary" />
                                    Traffic Gateway Terkini
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Log akses request yang baru saja masuk
                                </p>
                            </div>
                            <Badge variant="outline" className="text-[11px] font-mono">
                                Live Stream
                            </Badge>
                        </div>

                        <div className="divide-y divide-border">
                            {recentLogs.length > 0 ? (
                                recentLogs.map((log) => (
                                    <div key={log.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <MethodBadge method={log.http_method} />
                                            <div className="flex flex-col min-w-0">
                                                <span className="font-mono text-xs font-semibold text-foreground truncate">
                                                    /{log.request_path || log.short_url}
                                                </span>
                                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                                                    {log.is_mock ? (
                                                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
                                                            <SparklesIcon className="h-2.5 w-2.5" />
                                                            Fake Mock
                                                        </span>
                                                    ) : (
                                                        <span className="text-blue-600 dark:text-blue-400 font-medium">Real Server</span>
                                                    )}
                                                    {log.duration_ms !== null && <span>&bull; {log.duration_ms} ms</span>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="shrink-0 flex items-center gap-2">
                                            <StatusBadge status={log.response_status} />
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center text-xs text-muted-foreground">
                                    Belum ada log request yang terekam. Buka Sandbox untuk mengirim request pengujian.
                                </div>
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
