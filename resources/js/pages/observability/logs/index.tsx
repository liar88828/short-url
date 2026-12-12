import { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { clear, index } from '@/actions/App/Http/Controllers/ObservabilityLogsController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Pagination } from '@/components/pagination';
import { toast } from 'sonner';
import { LogEntryModal, LogLevelBadge } from './log-entry-modal';
import type { SystemLogEntry } from './log-entry-modal';
import type { PaginatedData, UrlAccessLog } from '@/types';
import {
    AlertCircleIcon,
    AlertTriangleIcon,
    EyeIcon,
    FileTextIcon,
    GlobeIcon,
    InfoIcon,
    RefreshCwIcon,
    RotateCcwIcon,
    ScrollTextIcon,
    SearchIcon,
    ShieldCheckIcon,
    Trash2Icon,
    XIcon,
} from 'lucide-react';

type LogFileMeta = {
    name: string;
    size_bytes: number;
    size_human: string;
    modified_at: string;
};

type SystemLogsPayload = {
    entries: SystemLogEntry[];
    meta: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        from: number;
        to: number;
    };
    summary: {
        total: number;
        error: number;
        warning: number;
        info: number;
        debug: number;
    };
    truncated: boolean;
};

type SsoLoginLogRow = {
    id: number;
    oauth_client_id: string | null;
    application_name: string | null;
    user_id: number | null;
    ip_address: string | null;
    status: string;
    user_agent: string | null;
    created_at: string | null;
    user?: {
        id: number;
        name: string;
        email: string;
    } | null;
    oauth_client?: {
        id: string;
        name: string;
    } | null;
};

type Props = {
    tab: 'system' | 'gateway' | 'sso';
    files: LogFileMeta[];
    selectedFile: string;
    systemLogs: SystemLogsPayload | null;
    gatewayLogs: PaginatedData<UrlAccessLog> | null;
    ssoLogs: PaginatedData<SsoLoginLogRow> | null;
    filters: {
        level: string;
        search: string;
        status: string;
    };
};

export default function ObservabilityLogs({ tab, files, selectedFile, systemLogs, gatewayLogs, ssoLogs, filters }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [level, setLevel] = useState(filters.level || 'all');
    const [status, setStatus] = useState(filters.status || 'all');
    const [selectedEntry, setSelectedEntry] = useState<SystemLogEntry | null>(null);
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

    function navigateWithParams(overrides: Record<string, string | number | undefined>) {
        router.get(
            index().url,
            {
                tab,
                file: selectedFile,
                level: level !== 'all' ? level : undefined,
                status: status !== 'all' ? status : undefined,
                search: search.trim() || undefined,
                ...overrides,
            },
            { preserveState: true, replace: true },
        );
    }

    function handleTabChange(nextTab: string) {
        setSearch('');
        router.get(
            index().url,
            {
                tab: nextTab,
                file: nextTab === 'system' ? selectedFile : undefined,
            },
            { preserveState: false },
        );
    }

    function handleClearLogFile() {
        if (!selectedFile || !confirm(`Kosongkan isi file ${selectedFile}? Aksi ini tidak dapat dibatalkan.`)) {
            return;
        }

        router.post(
            clear().url,
            { file: selectedFile },
            {
                preserveScroll: true,
                onSuccess: () => toast.success(`Log ${selectedFile} berhasil dikosongkan.`),
                onError: () => toast.error('Gagal mengosongkan log.'),
            },
        );
    }

    const summary = systemLogs?.summary ?? { total: 0, error: 0, warning: 0, info: 0, debug: 0 };

    return (
        <>
            <Head title="Observability — Logs" />

            <LogEntryModal entry={selectedEntry} onClose={() => setSelectedEntry(null)} />

            <div className="flex flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <ScrollTextIcon className="h-5 w-5" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight">System & Event Logs</h1>
                                <p className="text-sm text-muted-foreground">Captures application events, levels (error, warning, info, debug), timestamps, context, and stack traces.</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <label className="flex cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-xs font-medium">
                            <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
                            <span>Live Poll (5s)</span>
                        </label>
                        <Button variant="outline" size="sm" onClick={() => router.reload({ preserveUrl: true })}>
                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5" />
                            Refresh
                        </Button>
                        {tab === 'system' && selectedFile && (
                            <Button variant="destructive" size="sm" onClick={handleClearLogFile}>
                                <Trash2Icon className="mr-1.5 h-3.5 w-3.5" />
                                Clear File
                            </Button>
                        )}
                    </div>
                </div>

                <Tabs value={tab} onValueChange={handleTabChange}>
                    <TabsList>
                        <TabsTrigger value="system" className="gap-1.5">
                            <FileTextIcon className="h-3.5 w-3.5" />
                            System Logs
                        </TabsTrigger>
                        <TabsTrigger value="gateway" className="gap-1.5">
                            <GlobeIcon className="h-3.5 w-3.5" />
                            Gateway & API Logs
                        </TabsTrigger>
                        <TabsTrigger value="sso" className="gap-1.5">
                            <ShieldCheckIcon className="h-3.5 w-3.5" />
                            SSO Auth Logs
                        </TabsTrigger>
                    </TabsList>

                    {/* SYSTEM LOGS TAB */}
                    <TabsContent value="system" className="mt-4 space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription>Total Parsed Entries</CardDescription>
                                    <CardTitle className="text-2xl font-bold tabular-nums">{summary.total}</CardTitle>
                                </CardHeader>
                                <CardContent className="text-xs text-muted-foreground">{systemLogs?.truncated ? 'Showing latest 2 MB tail' : `File: ${selectedFile}`}</CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                                        <AlertCircleIcon className="h-3.5 w-3.5" />
                                        Errors & Critical
                                    </CardDescription>
                                    <CardTitle className="text-2xl font-bold text-rose-600 tabular-nums dark:text-rose-400">{summary.error}</CardTitle>
                                </CardHeader>
                                <CardContent className="text-xs text-muted-foreground">error, critical, alert, emergency</CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                                        <AlertTriangleIcon className="h-3.5 w-3.5" />
                                        Warnings
                                    </CardDescription>
                                    <CardTitle className="text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">{summary.warning}</CardTitle>
                                </CardHeader>
                                <CardContent className="text-xs text-muted-foreground">Non-fatal anomalies & notices</CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                                        <InfoIcon className="h-3.5 w-3.5" />
                                        Info & Debug
                                    </CardDescription>
                                    <CardTitle className="text-2xl font-bold text-sky-600 tabular-nums dark:text-sky-400">{summary.info + summary.debug}</CardTitle>
                                </CardHeader>
                                <CardContent className="text-xs text-muted-foreground">
                                    Info: {summary.info} · Debug: {summary.debug}
                                </CardContent>
                            </Card>
                        </div>

                        {/* Filters */}
                        <Card className="py-4">
                            <CardContent className="space-y-4">
                                {/* Quick Level Pills */}
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {[
                                            { key: 'all', label: 'All', count: summary.total },
                                            { key: 'error', label: 'Error', count: summary.error },
                                            { key: 'warning', label: 'Warning', count: summary.warning },
                                            { key: 'info', label: 'Info', count: summary.info },
                                            { key: 'debug', label: 'Debug', count: summary.debug },
                                        ].map((item) => {
                                            const active = level === item.key;

                                            return (
                                                <button
                                                    key={item.key}
                                                    type="button"
                                                    onClick={() => {
                                                        setLevel(item.key);
                                                        navigateWithParams({ level: item.key === 'all' ? undefined : item.key, page: 1 });
                                                    }}
                                                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                                                        active
                                                            ? 'border-primary bg-primary text-primary-foreground'
                                                            : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                                                    }`}
                                                >
                                                    <span>{item.label}</span>
                                                    <span className={`rounded px-1 font-mono text-[10px] ${active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-foreground'}`}>
                                                        {item.count}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {(level !== 'all' || search !== '') && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 px-2 text-xs text-muted-foreground"
                                            onClick={() => {
                                                setLevel('all');
                                                setSearch('');
                                                navigateWithParams({ level: undefined, search: undefined, page: 1 });
                                            }}
                                        >
                                            <RotateCcwIcon className="mr-1 h-3 w-3" />
                                            Reset Filter
                                        </Button>
                                    )}
                                </div>

                                {/* Form Controls Grid */}
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        navigateWithParams({ page: 1 });
                                    }}
                                    className="grid gap-3 md:grid-cols-12 md:items-end"
                                >
                                    <div className="min-w-0 space-y-1.5 md:col-span-3">
                                        <Label htmlFor="log-file-select" className="text-xs text-muted-foreground">
                                            Log File
                                        </Label>
                                        <Select
                                            value={selectedFile}
                                            onValueChange={(value) => {
                                                navigateWithParams({ file: value, page: 1 });
                                            }}
                                        >
                                            <SelectTrigger id="log-file-select" className="w-full">
                                                <SelectValue placeholder="Pilih file log" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {files.map((file) => (
                                                    <SelectItem key={file.name} value={file.name}>
                                                        {file.name} ({file.size_human})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="min-w-0 space-y-1.5 md:col-span-2">
                                        <Label htmlFor="log-level-select" className="text-xs text-muted-foreground">
                                            Level
                                        </Label>
                                        <Select
                                            value={level}
                                            onValueChange={(value) => {
                                                setLevel(value);
                                                navigateWithParams({ level: value === 'all' ? undefined : value, page: 1 });
                                            }}
                                        >
                                            <SelectTrigger id="log-level-select" className="w-full">
                                                <SelectValue placeholder="Semua Level" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Semua Level</SelectItem>
                                                <SelectItem value="error">Error / Critical</SelectItem>
                                                <SelectItem value="warning">Warning</SelectItem>
                                                <SelectItem value="info">Info / Notice</SelectItem>
                                                <SelectItem value="debug">Debug</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="mb-1.5 min-w-0 space-y-1.5 md:col-span-5">
                                        <Label htmlFor="log-search-input" className="text-xs text-muted-foreground">
                                            Search Message, Context, or Stack Trace
                                        </Label>
                                        <div className="relative">
                                            <SearchIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                            <Input
                                                id="log-search-input"
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                                placeholder="Cari pesan log, stack trace, atau context..."
                                                className="pr-8 pl-9"
                                            />
                                            {search !== '' && (
                                                <button
                                                    type="button"
                                                    aria-label="Clear search"
                                                    onClick={() => {
                                                        setSearch('');
                                                        navigateWithParams({ search: undefined, page: 1 });
                                                    }}
                                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                                >
                                                    <XIcon className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mb-1.5 flex items-center gap-2 md:col-span-2">
                                        <Button type="submit" className="flex-1">
                                            <SearchIcon className="mr-1.5 h-3.5 w-3.5" />
                                            Filter
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>

                        {/* Logs Table */}
                        <Card className="overflow-hidden">
                            <div tabIndex={0} role="region" aria-label="System log entries table" className="max-h-[620px] overflow-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead className="sticky top-0 z-10 border-b bg-muted/95 backdrop-blur">
                                        <tr className="text-xs font-semibold text-muted-foreground">
                                            <th className="w-44 px-4 py-3">Timestamp</th>
                                            <th className="w-28 px-4 py-3">Level</th>
                                            <th className="px-4 py-3">Message & Details</th>
                                            <th className="w-28 px-4 py-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {systemLogs && systemLogs.entries.length > 0 ? (
                                            systemLogs.entries.map((entry) => (
                                                <tr key={entry.id} className="transition-colors hover:bg-muted/40">
                                                    <td className="px-4 py-3 align-top font-mono text-xs whitespace-nowrap text-muted-foreground">
                                                        <div>{entry.timestamp}</div>
                                                        <div className="mt-0.5 text-[10px] opacity-75">{entry.environment}</div>
                                                    </td>
                                                    <td className="px-4 py-3 align-top">
                                                        <LogLevelBadge level={entry.level} />
                                                    </td>
                                                    <td className="max-w-xl px-4 py-3 align-top">
                                                        <p className="line-clamp-2 font-mono text-xs break-all text-foreground">{entry.message}</p>
                                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                            {entry.has_stack_trace && (
                                                                <Badge variant="outline" className="border-rose-500/20 bg-rose-500/5 text-[10px] text-rose-600 dark:text-rose-400">
                                                                    Stack Trace
                                                                </Badge>
                                                            )}
                                                            {entry.context && (
                                                                <Badge variant="outline" className="text-[10px]">
                                                                    JSON Context
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-right align-top">
                                                        <Button variant="ghost" size="sm" onClick={() => setSelectedEntry(entry)}>
                                                            <EyeIcon className="mr-1 h-3.5 w-3.5" />
                                                            Detail
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={4} className="px-4 py-12 text-center text-sm text-muted-foreground">
                                                    Tidak ada log entry yang cocok dengan filter saat ini.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {systemLogs && systemLogs.meta.last_page > 1 && (
                                <div className="flex flex-col items-center justify-between gap-2 border-t bg-muted/20 px-4 py-3 sm:flex-row">
                                    <div className="text-xs text-muted-foreground">
                                        Menampilkan {systemLogs.meta.from} - {systemLogs.meta.to} dari {systemLogs.meta.total} entries
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button variant="outline" size="sm" disabled={systemLogs.meta.current_page <= 1} onClick={() => navigateWithParams({ page: systemLogs.meta.current_page - 1 })}>
                                            Previous
                                        </Button>
                                        <span className="text-xs font-medium">
                                            Page {systemLogs.meta.current_page} / {systemLogs.meta.last_page}
                                        </span>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            disabled={systemLogs.meta.current_page >= systemLogs.meta.last_page}
                                            onClick={() => navigateWithParams({ page: systemLogs.meta.current_page + 1 })}
                                        >
                                            Next
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </Card>
                    </TabsContent>

                    {/* GATEWAY & API LOGS TAB */}
                    <TabsContent value="gateway" className="mt-4 space-y-4">
                        <Card>
                            <CardContent className="pt-6">
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        navigateWithParams({ tab: 'gateway', page: 1 });
                                    }}
                                    className="flex flex-col gap-3 md:flex-row md:items-center"
                                >
                                    <div className="w-full md:w-44">
                                        <Select
                                            value={status}
                                            onValueChange={(value) => {
                                                setStatus(value);
                                                navigateWithParams({ tab: 'gateway', status: value === 'all' ? undefined : value, page: 1 });
                                            }}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Semua Status</SelectItem>
                                                <SelectItem value="success">2xx Success</SelectItem>
                                                <SelectItem value="error">4xx / 5xx Errors</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="relative flex-1">
                                        <SearchIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari path, short URL, IP, atau failure reason..." className="pl-9" />
                                    </div>

                                    <Button type="submit" size="sm">
                                        Filter
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>

                        <Card className="overflow-hidden">
                            <div tabIndex={0} role="region" aria-label="Gateway access logs table" className="max-h-[600px] overflow-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead className="sticky top-0 z-10 border-b bg-muted/95 backdrop-blur">
                                        <tr className="text-xs font-semibold text-muted-foreground">
                                            <th className="px-4 py-3">Accessed At</th>
                                            <th className="px-4 py-3">Method & Path</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Duration</th>
                                            <th className="px-4 py-3">Client IP</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {gatewayLogs && gatewayLogs.data.length > 0 ? (
                                            gatewayLogs.data.map((log) => (
                                                <tr key={log.id} className="hover:bg-muted/40">
                                                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-muted-foreground">{log.accessed_at}</td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-2">
                                                            <Badge variant="outline" className="font-mono text-[10px] font-bold">
                                                                {log.http_method}
                                                            </Badge>
                                                            <span className="font-mono text-xs text-foreground">/{log.request_path}</span>
                                                        </div>
                                                        {log.failure_reason && <div className="mt-1 font-mono text-[11px] text-rose-600 dark:text-rose-400">Reason: {log.failure_reason}</div>}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                log.response_status && log.response_status >= 400
                                                                    ? 'border-rose-500/30 bg-rose-500/10 font-mono text-xs text-rose-600 dark:text-rose-400'
                                                                    : 'border-emerald-500/30 bg-emerald-500/10 font-mono text-xs text-emerald-600 dark:text-emerald-400'
                                                            }
                                                        >
                                                            {log.response_status ?? '-'}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3 font-mono text-xs">{log.duration_ms !== null ? `${log.duration_ms} ms` : '-'}</td>
                                                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{log.ip_address ?? '-'}</td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="px-4 py-12 text-center text-sm text-muted-foreground">
                                                    Belum ada log gateway / API yang tercatat.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <Pagination data={gatewayLogs} itemName="gateway logs" />
                        </Card>
                    </TabsContent>

                    {/* SSO AUTH LOGS TAB */}
                    <TabsContent value="sso" className="mt-4 space-y-4">
                        <Card>
                            <CardContent className="pt-6">
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        navigateWithParams({ tab: 'sso', page: 1 });
                                    }}
                                    className="flex flex-col gap-3 md:flex-row md:items-center"
                                >
                                    <div className="w-full md:w-44">
                                        <Select
                                            value={status}
                                            onValueChange={(value) => {
                                                setStatus(value);
                                                navigateWithParams({ tab: 'sso', status: value === 'all' ? undefined : value, page: 1 });
                                            }}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Semua Status</SelectItem>
                                                <SelectItem value="SUCCESS">SUCCESS</SelectItem>
                                                <SelectItem value="FAILURE">FAILURE</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="relative flex-1">
                                        <SearchIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari aplikasi SSO atau IP..." className="pl-9" />
                                    </div>

                                    <Button type="submit" size="sm">
                                        Filter
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>

                        <Card className="overflow-hidden">
                            <div tabIndex={0} role="region" aria-label="SSO authentication logs table" className="max-h-[600px] overflow-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead className="sticky top-0 z-10 border-b bg-muted/95 backdrop-blur">
                                        <tr className="text-xs font-semibold text-muted-foreground">
                                            <th className="px-4 py-3">Timestamp</th>
                                            <th className="px-4 py-3">Application</th>
                                            <th className="px-4 py-3">User</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">IP Address</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {ssoLogs && ssoLogs.data.length > 0 ? (
                                            ssoLogs.data.map((log) => (
                                                <tr key={log.id} className="hover:bg-muted/40">
                                                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-muted-foreground">{log.created_at}</td>
                                                    <td className="px-4 py-3 font-medium">{log.oauth_client?.name ?? log.application_name ?? 'Single Sign-On'}</td>
                                                    <td className="px-4 py-3 text-xs">
                                                        {log.user ? (
                                                            <div>
                                                                <div className="font-medium text-foreground">{log.user.name}</div>
                                                                <div className="text-muted-foreground">{log.user.email}</div>
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted-foreground">Unknown user</span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                log.status === 'SUCCESS'
                                                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-600 dark:text-emerald-400'
                                                                    : 'border-rose-500/30 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-400'
                                                            }
                                                        >
                                                            {log.status}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{log.ip_address ?? '-'}</td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="px-4 py-12 text-center text-sm text-muted-foreground">
                                                    Belum ada log autentikasi SSO.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <Pagination data={ssoLogs} itemName="SSO logs" />
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </>
    );
}
