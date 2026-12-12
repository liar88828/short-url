import { useEffect, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Calendar, CheckCircle2, ChevronDown, Download, ExternalLink, Flame, Layers, LogIn, RefreshCw, Search, Trophy } from 'lucide-react';
import { exportMethod, index } from '@/actions/App/Http/Controllers/SsoPopularAppsController';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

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

    const handleDaysChange = (value: string) => {
        if (!value) {
            return;
        }

        const days = Number.parseInt(value, 10);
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

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Flame className="size-6 text-primary" />
                        <h1 className="text-xl font-bold tracking-tight uppercase">Aplikasi Terpopuler</h1>
                    </div>
                    <p className="text-xs text-muted-foreground">Navigation &gt; Aplikasi Terpopuler</p>
                </div>

                {/* Top Filter Toolbar */}
                <div className="flex w-full flex-col gap-4">
                    <div className="w-full">
                        <h2 className="text-lg font-semibold">Aplikasi Paling Sering Dibuka</h2>
                        <p className="text-sm text-muted-foreground">Daftar aplikasi yang paling banyak digunakan oleh pengguna dalam rentang waktu terpilih.</p>
                    </div>

                    <div className="flex w-full flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button type="button" variant="outline" size="sm">
                                        <Layers data-icon="inline-start" />
                                        Pilih Aplikasi
                                        <Badge variant="secondary" className="ml-1">
                                            {selectedAppIds.length === 0 ? 'Semua' : selectedAppIds.length}
                                        </Badge>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-60">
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
                                            <label key={app.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent">
                                                <Checkbox checked={selectedAppIds.includes(app.id)} onCheckedChange={() => toggleAppSelection(app.id)} />
                                                <span className="truncate">{app.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                </DropdownMenuContent>
                            </DropdownMenu>

                            <ToggleGroup type="single" variant="outline" size="sm" value={filters.days ? String(filters.days) : ''} onValueChange={handleDaysChange}>
                                <ToggleGroupItem value="7">7 Hari</ToggleGroupItem>
                                <ToggleGroupItem value="14">14 Hari</ToggleGroupItem>
                                <ToggleGroupItem value="30">30 Hari</ToggleGroupItem>
                            </ToggleGroup>

                            <div className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs">
                                <Calendar className="size-3.5 text-muted-foreground" />
                                <input type="date" value={fromDate} onChange={(e) => handleDateApply(e.target.value, toDate)} className="bg-transparent outline-none" aria-label="Dari tanggal" />
                                <span className="text-muted-foreground">-</span>
                                <input type="date" value={toDate} onChange={(e) => handleDateApply(fromDate, e.target.value)} className="bg-transparent outline-none" aria-label="Sampai tanggal" />
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button type="button" variant="outline" size="sm">
                                        <Download data-icon="inline-start" />
                                        Unduh Laporan
                                        <ChevronDown data-icon="inline-end" />
                                    </Button>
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

                            <Button type="button" variant="outline" size="sm" onClick={() => router.reload()}>
                                <RefreshCw data-icon="inline-start" />
                                Perbarui
                            </Button>
                        </div>
                    </div>
                </div>

                {/* 3 KPI Summary Cards */}
                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardContent className="flex items-center gap-4 pt-6">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <LogIn className="size-5" />
                            </div>
                            <div className="flex flex-col gap-0.5">
                                <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Total Login Berhasil</span>
                                <div className="flex items-baseline gap-1.5">
                                    <span className="text-2xl font-bold">{formatNumber(summary.total_logins)}</span>
                                    <span className="text-xs text-muted-foreground">kali dibuka</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center gap-4 pt-6">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <CheckCircle2 className="size-5" />
                            </div>
                            <div className="flex flex-col gap-0.5">
                                <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Pengguna Yang Masuk</span>
                                <div className="flex items-baseline gap-1.5">
                                    <span className="text-2xl font-bold">{formatNumber(summary.unique_users)}</span>
                                    <span className="text-xs text-muted-foreground">orang</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center gap-4 pt-6">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Trophy className="size-5" />
                            </div>
                            <div className="flex flex-col gap-0.5">
                                <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Paling Banyak Dibuka</span>
                                <span className="truncate text-2xl font-bold">{summary.top_app_name ?? '-'}</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Top 3 Applications */}
                <div className="flex flex-col gap-3">
                    <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Top 3 Aplikasi Terbanyak Digunakan</h3>

                    {topApps.length === 0 ? (
                        <Card>
                            <CardContent className="py-10 text-center text-sm text-muted-foreground">Belum ada aplikasi SSO terdaftar pada rentang waktu ini.</CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-3">
                            {topApps.map((app, idx) => (
                                <Card key={app.id}>
                                    <CardHeader className="flex flex-row items-center justify-between pb-3">
                                        <Badge variant={idx === 0 ? 'default' : 'secondary'}>#{idx + 1}</Badge>
                                        <Badge variant={app.revoked ? 'destructive' : 'outline'}>{app.revoked ? 'Revoked' : 'Aktif'}</Badge>
                                    </CardHeader>

                                    <CardContent className="flex flex-col gap-4">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="size-10 rounded-lg border">
                                                {app.logo_url && <AvatarImage src={app.logo_url} alt={app.name} />}
                                                <AvatarFallback className="rounded-lg text-xs font-semibold">{appInitials(app.name)}</AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1">
                                                <div className="truncate font-semibold">{app.name}</div>
                                                {app.origin_url && (
                                                    <a
                                                        href={app.origin_url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="flex items-center gap-1 truncate text-xs text-muted-foreground hover:text-foreground"
                                                    >
                                                        <span className="truncate">{app.origin_url.replace(/^https?:\/\//, '')}</span>
                                                        <ExternalLink className="size-3 shrink-0" />
                                                    </a>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3">
                                            <div className="flex items-baseline justify-between">
                                                <span className="text-xs text-muted-foreground">Dibuka:</span>
                                                <div className="flex items-baseline gap-1">
                                                    <span className="text-xl font-bold">{formatNumber(app.opens_count)}</span>
                                                    <span className="text-xs text-muted-foreground">kali</span>
                                                </div>
                                            </div>
                                            <Separator />
                                            <div className="flex items-baseline justify-between text-xs">
                                                <span className="text-muted-foreground">Oleh:</span>
                                                <span className="font-semibold">{formatNumber(app.unique_users_count)} orang</span>
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-1.5">
                                            <Progress value={app.share_percentage} />
                                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                                <span>{app.share_percentage}% dari semua login</span>
                                                <span>{formatRelativeTime(app.last_accessed_at)}</span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>

                {/* Full Ranking Table */}
                <Card>
                    <CardHeader className="flex flex-wrap items-center justify-between gap-4 sm:flex-row">
                        <div>
                            <CardTitle className="text-base">Daftar Lengkap Peringkat Aplikasi</CardTitle>
                            <CardDescription>Urutan aplikasi dari yang paling sering dibuka ke yang paling jarang.</CardDescription>
                        </div>

                        <div className="relative w-full max-w-xs">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama aplikasi..." className="pl-9" />
                        </div>
                    </CardHeader>

                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    <TableHead className="w-16 pl-6">NO</TableHead>
                                    <TableHead>APLIKASI</TableHead>
                                    <TableHead>DIBUKA</TableHead>
                                    <TableHead>JUMLAH ORANG</TableHead>
                                    <TableHead>TERAKHIR DIAKSES</TableHead>
                                    <TableHead className="pr-6 text-right">STATUS</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {apps.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                                            Tidak ada aplikasi yang cocok dengan pencarian.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    apps.map((app, idx) => (
                                        <TableRow key={app.id}>
                                            <TableCell className="pl-6 font-mono text-xs text-muted-foreground">{idx + 1}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="size-8 rounded-md border">
                                                        {app.logo_url && <AvatarImage src={app.logo_url} alt={app.name} />}
                                                        <AvatarFallback className="rounded-md text-[10px] font-semibold">{appInitials(app.name)}</AvatarFallback>
                                                    </Avatar>
                                                    <div className="flex flex-col">
                                                        <span className="font-medium">{app.name}</span>
                                                        {app.origin_url && <span className="text-xs text-muted-foreground">{app.origin_url}</span>}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-semibold">{formatNumber(app.opens_count)} kali</TableCell>
                                            <TableCell>{formatNumber(app.unique_users_count)} orang</TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{formatRelativeTime(app.last_accessed_at)}</TableCell>
                                            <TableCell className="pr-6 text-right">
                                                <Badge variant={app.revoked ? 'destructive' : 'secondary'}>{app.revoked ? 'Revoked' : 'Aktif'}</Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
