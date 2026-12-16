import { Head, router } from '@inertiajs/react';
import { Calendar, ChevronDown, Download, ExternalLink, Layers, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { exportMethod, index } from '@/actions/App/Http/Controllers/SsoPopularAppsController';
import { EvaStatTile } from '@/components/evangelion/sync/stat-tile';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaInput, EvaInputSearch } from '@/components/evangelion/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';

type PopularAppMetric = {
    id: string;
    name: string;
    origin_url: string | null;
    logo_url: string | null;
    revoked: boolean;
    opens_count: number;
    unique_users_count: number;
    share_percentage: number;
    last_accessed_at: string | null;
};

type AvailableAppOption = {
    id: string;
    name: string;
};

type Props = {
    summary: {
        total_logins: number;
        unique_users: number;
        top_app_name: string | null;
    };
    topApps: PopularAppMetric[];
    apps: PopularAppMetric[];
    availableApps: AvailableAppOption[];
    filters: {
        days: number | null;
        from: string;
        to: string;
        app_ids: string[];
        search: string;
    };
};

function formatNumber(value: number): string {
    return new Intl.NumberFormat('id-ID').format(value);
}

function formatRelativeTime(iso: string | null): string {
    if (!iso) {
        return 'Belum ada akses';
    }

    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
        return '-';
    }

    const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
    const absSeconds = Math.abs(diffSeconds);
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

    if (absSeconds < 60) {
        return rtf.format(diffSeconds, 'second');
    }

    const diffMinutes = Math.round(diffSeconds / 60);

    if (Math.abs(diffMinutes) < 60) {
        return rtf.format(diffMinutes, 'minute');
    }

    const diffHours = Math.round(diffMinutes / 60);

    if (Math.abs(diffHours) < 24) {
        return rtf.format(diffHours, 'hour');
    }

    const diffDays = Math.round(diffHours / 24);

    return rtf.format(diffDays, 'day');
}

function appInitials(name: string): string {
    return (
        name
            .replace(/^@/, '')
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('') || 'AP'
    );
}

const DAY_OPTIONS = [
    { value: 7, label: '7 Hari' },
    { value: 14, label: '14 Hari' },
    { value: 30, label: '30 Hari' },
];

export default function SsoPopularAppsIndex({ summary, topApps, apps, availableApps, filters }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [fromDate, setFromDate] = useState(filters.from);
    const [toDate, setToDate] = useState(filters.to);
    const [selectedAppIds, setSelectedAppIds] = useState<string[]>(filters.app_ids);
    const isInitialMount = useRef(true);

    const navigateWithFilters = (next: { days?: number | null; from?: string; to?: string; app_ids?: string[]; search?: string }) => {
        const query: Record<string, string | number | string[] | undefined> = {
            app_ids: (next.app_ids ?? selectedAppIds).length > 0 ? (next.app_ids ?? selectedAppIds) : undefined,
            search: (next.search ?? search) || undefined,
        };

        if (next.days !== undefined && next.days !== null) {
            query.days = next.days;
        } else {
            query.from = next.from ?? fromDate;
            query.to = next.to ?? toDate;
        }

        router.get(index().url, query, { preserveState: true, preserveScroll: true, replace: true });
    };

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;

            return;
        }

        const timer = window.setTimeout(() => {
            navigateWithFilters({
                days: filters.days,
                from: fromDate,
                to: toDate,
                app_ids: selectedAppIds,
                search,
            });
        }, 300);

        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const handleDaysChange = (days: number) => {
        navigateWithFilters({ days, app_ids: selectedAppIds, search });
    };

    const handleDateApply = (nextFrom: string, nextTo: string) => {
        setFromDate(nextFrom);
        setToDate(nextTo);

        if (nextFrom && nextTo) {
            navigateWithFilters({ days: null, from: nextFrom, to: nextTo, app_ids: selectedAppIds, search });
        }
    };

    const toggleAppSelection = (appId: string) => {
        const next = selectedAppIds.includes(appId) ? selectedAppIds.filter((id) => id !== appId) : [...selectedAppIds, appId];
        setSelectedAppIds(next);
        navigateWithFilters({
            days: filters.days,
            from: fromDate,
            to: toDate,
            app_ids: next,
            search,
        });
    };

    const selectAllApps = () => {
        setSelectedAppIds([]);
        navigateWithFilters({
            days: filters.days,
            from: fromDate,
            to: toDate,
            app_ids: [],
            search,
        });
    };

    const exportHref = (format: 'csv' | 'json'): string =>
        exportMethod.url({
            query: {
                format,
                days: filters.days ?? undefined,
                from: filters.days ? undefined : fromDate,
                to: filters.days ? undefined : toDate,
                app_ids: selectedAppIds.length > 0 ? selectedAppIds : undefined,
                search: search || undefined,
            },
        });

    return (
        <>
            <Head title="Aplikasi Terpopuler" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="APP TELEMETRY" labelJp="人気統計" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                SSO RANKING
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            Aplikasi Terpopuler
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Daftar aplikasi yang paling banyak digunakan oleh pengguna dalam rentang waktu terpilih.
                        </p>
                    </div>
                </div>

                {/* Top Filter Toolbar */}
                <div className="flex w-full flex-wrap items-center justify-between gap-3 p-3.5" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button type="button" className="eu-btn">
                                    <Layers className="size-3.5" />
                                    Pilih Aplikasi
                                    <span className="eu-badge" data-variant="blue">
                                        {selectedAppIds.length === 0 ? 'Semua' : selectedAppIds.length}
                                    </span>
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-60">
                                <DropdownMenuLabel>Filter Aplikasi SSO</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuGroup>
                                    <DropdownMenuItem onSelect={selectAllApps}>
                                        <span className="font-medium">Semua Aplikasi</span>
                                    </DropdownMenuItem>
                                </DropdownMenuGroup>
                                <DropdownMenuSeparator />
                                <div className="flex max-h-56 flex-col gap-1 overflow-y-auto p-1">
                                    {availableApps.map((app) => (
                                        <label key={app.id} className="flex cursor-pointer items-center gap-2 px-2 py-1.5 text-sm hover:bg-accent">
                                            <EvaCheckbox checked={selectedAppIds.includes(app.id)} onCheckedChange={() => toggleAppSelection(app.id)} />
                                            <span className="truncate">{app.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <div className="eu-seg" role="group" aria-label="Rentang hari">
                            {DAY_OPTIONS.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    className="eu-seg-item"
                                    data-selected={filters.days === option.value ? '' : undefined}
                                    onClick={() => handleDaysChange(option.value)}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>

                        <div
                            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
                            style={{
                                border: '1px solid var(--eu-border)',
                                background: 'var(--eu-bg)',
                                fontFamily: 'var(--eva-mono), monospace',
                            }}
                        >
                            <Calendar className="size-3.5" style={{ color: 'var(--eu-accent)' }} />
                            <EvaInput
                                type="date"
                                value={fromDate}
                                onChange={(e) => handleDateApply(e.target.value, toDate)}
                                className="h-auto w-auto border-0 bg-transparent p-0 text-xs"
                                aria-label="Dari tanggal"
                            />
                            <span style={{ color: 'var(--eu-muted)' }}>-</span>
                            <EvaInput
                                type="date"
                                value={toDate}
                                onChange={(e) => handleDateApply(fromDate, e.target.value)}
                                className="h-auto w-auto border-0 bg-transparent p-0 text-xs"
                                aria-label="Sampai tanggal"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button type="button" className="eu-btn" data-variant="nominal">
                                    <Download className="size-3.5" />
                                    Unduh Laporan
                                    <ChevronDown className="size-3.5" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuGroup>
                                    <DropdownMenuItem asChild>
                                        <a href={exportHref('csv')}>Unduh CSV (.csv)</a>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <a href={exportHref('json')}>Unduh JSON (.json)</a>
                                    </DropdownMenuItem>
                                </DropdownMenuGroup>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <button type="button" className="eu-btn" onClick={() => router.reload()}>
                            <RefreshCw className="size-3.5" />
                            Perbarui
                        </button>
                    </div>
                </div>

                {/* 3 KPI Summary Cards */}
                <div className="grid gap-4 md:grid-cols-3">
                    <EvaStatTile label="TOTAL LOGIN" labelJp="認証回数" value={formatNumber(summary.total_logins)} unit="OPENS" caption="Total login berhasil" tone="ok" />
                    <EvaStatTile label="PENGGUNA UNIK" labelJp="利用者" value={formatNumber(summary.unique_users)} unit="USERS" caption="Pengguna yang masuk" tone="default" />
                    <EvaStatTile label="TOP APPLICATION" labelJp="首位" value={summary.top_app_name ?? '-'} caption="Paling banyak dibuka" tone="ok" />
                </div>

                {/* Top 3 Applications */}
                <div className="flex flex-col gap-3">
                    <h3 className="text-xs font-semibold tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                        TOP 3 APLIKASI TERBANYAK DIGUNAKAN
                    </h3>

                    {topApps.length === 0 ? (
                        <div className="py-10 text-center text-sm" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)', color: 'var(--eu-muted)' }}>
                            Belum ada aplikasi SSO terdaftar pada rentang waktu ini.
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-3">
                            {topApps.map((app, idx) => (
                                <article key={app.id} className="flex flex-col gap-4 p-4" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="eu-badge" data-variant={idx === 0 ? 'blue' : undefined}>
                                            #{idx + 1}
                                        </span>
                                        <span className="eu-badge" data-variant={app.revoked ? 'emergency' : 'mint'}>
                                            {app.revoked ? 'Revoked' : 'Aktif'}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <Avatar className="size-10 rounded-none border" style={{ borderColor: 'var(--eu-border)' }}>
                                            {app.logo_url && <AvatarImage src={app.logo_url} alt={app.name} />}
                                            <AvatarFallback className="rounded-none text-xs font-semibold">{appInitials(app.name)}</AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                                {app.name}
                                            </div>
                                            {app.origin_url && (
                                                <a
                                                    href={app.origin_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="flex items-center gap-1 truncate text-xs hover:underline"
                                                    style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}
                                                >
                                                    <span className="truncate">{app.origin_url.replace(/^https?:\/\//, '')}</span>
                                                    <ExternalLink className="size-3 shrink-0" />
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2 p-3" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                        <div className="flex items-baseline justify-between">
                                            <span className="text-xs uppercase" style={{ color: 'var(--eu-muted)' }}>
                                                Dibuka:
                                            </span>
                                            <div className="flex items-baseline gap-1">
                                                <span className="text-xl font-bold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                                    {formatNumber(app.opens_count)}
                                                </span>
                                                <span className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                    kali
                                                </span>
                                            </div>
                                        </div>
                                        <div className="h-px w-full" style={{ background: 'var(--eu-border-soft)' }} />
                                        <div className="flex items-baseline justify-between text-xs">
                                            <span className="uppercase" style={{ color: 'var(--eu-muted)' }}>
                                                Oleh:
                                            </span>
                                            <span className="font-semibold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-ink)' }}>
                                                {formatNumber(app.unique_users_count)} orang
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <div className="h-2 w-full overflow-hidden" style={{ border: '1px solid var(--eu-border-soft)', background: 'var(--eu-bg)' }}>
                                            <div
                                                className="h-full transition-all"
                                                style={{
                                                    width: `${Math.min(100, Math.max(0, app.share_percentage))}%`,
                                                    background: idx === 0 ? 'var(--eu-mint)' : 'var(--eu-accent)',
                                                }}
                                            />
                                        </div>
                                        <div className="flex items-center justify-between text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            <span>{app.share_percentage}% dari semua login</span>
                                            <span>{formatRelativeTime(app.last_accessed_at)}</span>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>

                {/* Full Ranking Table */}
                <div className="overflow-hidden" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:flex-row" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                        <div>
                            <h2 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                Daftar Lengkap Peringkat Aplikasi
                            </h2>
                            <p className="text-xs" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                                Urutan aplikasi dari yang paling sering dibuka ke yang paling jarang.
                            </p>
                        </div>

                        <EvaInputSearch containerClassName="max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama aplikasi..." />
                    </div>

                    <EvaTable>
                        <EvaTableHeader>
                            <EvaTableRow>
                                <EvaTableHead className="w-16 pl-6">NO</EvaTableHead>
                                <EvaTableHead>APLIKASI</EvaTableHead>
                                <EvaTableHead>DIBUKA</EvaTableHead>
                                <EvaTableHead>JUMLAH ORANG</EvaTableHead>
                                <EvaTableHead>TERAKHIR DIAKSES</EvaTableHead>
                                <EvaTableHead className="pr-6 text-right">STATUS</EvaTableHead>
                            </EvaTableRow>
                        </EvaTableHeader>
                        <EvaTableBody>
                            {apps.length === 0 ? (
                                <EvaTableRow>
                                    <EvaTableCell colSpan={6} className="py-10 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                        Tidak ada aplikasi yang cocok dengan pencarian.
                                    </EvaTableCell>
                                </EvaTableRow>
                            ) : (
                                apps.map((app, idx) => (
                                    <EvaTableRow key={app.id}>
                                        <EvaTableCell className="pl-6 text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            {idx + 1}
                                        </EvaTableCell>
                                        <EvaTableCell>
                                            <div className="flex items-center gap-3">
                                                <Avatar className="size-8 rounded-none border" style={{ borderColor: 'var(--eu-border)' }}>
                                                    {app.logo_url && <AvatarImage src={app.logo_url} alt={app.name} />}
                                                    <AvatarFallback className="rounded-none text-[10px] font-semibold">{appInitials(app.name)}</AvatarFallback>
                                                </Avatar>
                                                <div className="flex flex-col">
                                                    <span className="font-medium">{app.name}</span>
                                                    {app.origin_url && (
                                                        <span className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                            {app.origin_url}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </EvaTableCell>
                                        <EvaTableCell className="font-semibold" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                            {formatNumber(app.opens_count)} kali
                                        </EvaTableCell>
                                        <EvaTableCell style={{ fontFamily: 'var(--eva-mono), monospace' }}>{formatNumber(app.unique_users_count)} orang</EvaTableCell>
                                        <EvaTableCell className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            {formatRelativeTime(app.last_accessed_at)}
                                        </EvaTableCell>
                                        <EvaTableCell className="pr-6 text-right">
                                            <span className="eu-badge" data-variant={app.revoked ? 'emergency' : 'mint'}>
                                                {app.revoked ? 'Revoked' : 'Aktif'}
                                            </span>
                                        </EvaTableCell>
                                    </EvaTableRow>
                                ))
                            )}
                        </EvaTableBody>
                    </EvaTable>
                </div>
            </div>
        </>
    );
}
