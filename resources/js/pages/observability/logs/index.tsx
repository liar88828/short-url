import { Head, router } from '@inertiajs/react';
import { EyeIcon, FileTextIcon, GlobeIcon, RefreshCwIcon, RotateCcwIcon, SearchIcon, ShieldCheckIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { clear, index } from '@/actions/App/Http/Controllers/ObservabilityLogsController';
import { playSfx } from '@/components/evangelion/sfx';
import { EvaStatTile } from '@/components/evangelion/sync/stat-tile';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/evangelion/tabs';
import { Pagination } from '@/components/pagination';
import { EvaSelect, EvaSelectContent, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { EvaSwitch } from '@/components/evangelion/switch';
import { Label } from '@/components/ui/label';
import type { PaginatedData, UrlAccessLog } from '@/types';
import { LogEntryModal, LogLevelBadge } from './log-entry-modal';
import type { SystemLogEntry } from './log-entry-modal';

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
        playSfx('select');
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

        playSfx('alert');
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

            <div className="flex flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="EVENT STREAM" labelJp="記録監視" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                OBSERVABILITY // LOGS
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            System &amp; Event Logs
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Captures application events, levels (error, warning, info, debug), timestamps, context, and stack traces.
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
                            <span>LIVE POLL (5S)</span>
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
                        {tab === 'system' && selectedFile && (
                            <button type="button" className="eu-btn" data-variant="emergency" onClick={handleClearLogFile}>
                                <Trash2Icon className="size-3.5" />
                                Clear File
                            </button>
                        )}
                    </div>
                </div>

                <Tabs value={tab} onValueChange={handleTabChange}>
                    <TabsList>
                        <TabsTab value="system" className="flex items-center gap-1.5">
                            <FileTextIcon className="size-3.5" />
                            System Logs
                        </TabsTab>
                        <TabsTab value="gateway" className="flex items-center gap-1.5">
                            <GlobeIcon className="size-3.5" />
                            Gateway &amp; API Logs
                        </TabsTab>
                        <TabsTab value="sso" className="flex items-center gap-1.5">
                            <ShieldCheckIcon className="size-3.5" />
                            SSO Auth Logs
                        </TabsTab>
                    </TabsList>

                    {/* SYSTEM LOGS TAB */}
                    <TabsPanel value="system" className="space-y-4">
                        <div className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <EvaStatTile
                                label="TOTAL PARSED"
                                labelJp="総件数"
                                value={summary.total}
                                unit="ENTRIES"
                                caption={systemLogs?.truncated ? 'Showing latest 2 MB tail' : `File: ${selectedFile}`}
                                tone="default"
                            />
                            <EvaStatTile
                                label="ERRORS & CRITICAL"
                                labelJp="異常"
                                value={summary.error}
                                unit="ERR"
                                caption="error, critical, alert, emergency"
                                tone={summary.error > 0 ? 'alert' : 'default'}
                            />
                            <EvaStatTile label="WARNINGS" labelJp="警告" value={summary.warning} unit="WARN" caption="Non-fatal anomalies & notices" tone={summary.warning > 0 ? 'warn' : 'default'} />
                            <EvaStatTile label="INFO & DEBUG" labelJp="情報" value={summary.info + summary.debug} unit="LOG" caption={`Info: ${summary.info} · Debug: ${summary.debug}`} tone="ok" />
                        </div>

                        {/* Filters */}
                        <div className="space-y-4 p-4" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                            {/* Quick Level Pills */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-3" style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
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
                                                className="eu-btn"
                                                data-variant={active ? 'primary' : undefined}
                                                style={{ padding: '4px 10px', fontSize: '11px' }}
                                                onClick={() => {
                                                    playSfx('select');
                                                    setLevel(item.key);
                                                    navigateWithParams({ level: item.key === 'all' ? undefined : item.key, page: 1 });
                                                }}
                                            >
                                                <span>{item.label}</span>
                                                <span style={{ fontFamily: 'var(--eva-mono), monospace', opacity: 0.8 }}>({item.count})</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {(level !== 'all' || search !== '') && (
                                    <button
                                        type="button"
                                        className="eu-btn"
                                        style={{ padding: '4px 10px', fontSize: '11px' }}
                                        onClick={() => {
                                            setLevel('all');
                                            setSearch('');
                                            navigateWithParams({ level: undefined, search: undefined, page: 1 });
                                        }}
                                    >
                                        <RotateCcwIcon className="size-3" />
                                        Reset Filter
                                    </button>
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
                                    <Label htmlFor="log-file-select" className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                        Log File
                                    </Label>
                                    <EvaSelect
                                        value={selectedFile}
                                        onValueChange={(value) => {
                                            navigateWithParams({ file: value, page: 1 });
                                        }}
                                    >
                                        <EvaSelectTrigger id="log-file-select" className="w-full">
                                            <EvaSelectValue placeholder="Pilih file log" />
                                        </EvaSelectTrigger>
                                        <EvaSelectContent>
                                            {files.map((file) => (
                                                <EvaSelectItem key={file.name} value={file.name}>
                                                    {file.name} ({file.size_human})
                                                </EvaSelectItem>
                                            ))}
                                        </EvaSelectContent>
                                    </EvaSelect>
                                </div>

                                <div className="min-w-0 space-y-1.5 md:col-span-2">
                                    <Label htmlFor="log-level-select" className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                        Level
                                    </Label>
                                    <EvaSelect
                                        value={level}
                                        onValueChange={(value) => {
                                            setLevel(value);
                                            navigateWithParams({ level: value === 'all' ? undefined : value, page: 1 });
                                        }}
                                    >
                                        <EvaSelectTrigger id="log-level-select" className="w-full">
                                            <EvaSelectValue placeholder="Semua Level" />
                                        </EvaSelectTrigger>
                                        <EvaSelectContent>
                                            <EvaSelectItem value="all">Semua Level</EvaSelectItem>
                                            <EvaSelectItem value="error">Error / Critical</EvaSelectItem>
                                            <EvaSelectItem value="warning">Warning</EvaSelectItem>
                                            <EvaSelectItem value="info">Info / Notice</EvaSelectItem>
                                            <EvaSelectItem value="debug">Debug</EvaSelectItem>
                                        </EvaSelectContent>
                                    </EvaSelect>
                                </div>

                                <div className="min-w-0 space-y-1.5 md:col-span-5">
                                    <Label htmlFor="log-search-input" className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                        Search Message, Context, or Stack Trace
                                    </Label>
                                    <div className="relative">
                                        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" style={{ color: 'var(--eu-muted)' }} />
                                        <input
                                            id="log-search-input"
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            placeholder="Cari pesan log, stack trace, atau context..."
                                            className="eu-input h-9 w-full pr-8 pl-9 text-xs"
                                        />
                                        {search !== '' && (
                                            <button
                                                type="button"
                                                aria-label="Clear search"
                                                onClick={() => {
                                                    setSearch('');
                                                    navigateWithParams({ search: undefined, page: 1 });
                                                }}
                                                className="absolute top-1/2 right-2.5 -translate-y-1/2"
                                                style={{ color: 'var(--eu-muted)' }}
                                            >
                                                <XIcon className="size-3.5" />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 md:col-span-2">
                                    <button type="submit" className="eu-btn w-full justify-center" data-variant="primary">
                                        <SearchIcon className="size-3.5" />
                                        Filter
                                    </button>
                                </div>
                            </form>
                        </div>

                        {/* Logs Table */}
                        <div className="overflow-hidden" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                            <div tabIndex={0} role="region" aria-label="System log entries table" className="max-h-[620px] overflow-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead
                                        className="sticky top-0 z-10 font-mono text-xs tracking-wider uppercase"
                                        style={{ borderBottom: '1px solid var(--eu-border)', background: 'var(--eu-surface-2)', color: 'var(--eu-muted)' }}
                                    >
                                        <tr>
                                            <th className="w-44 px-4 py-3">Timestamp</th>
                                            <th className="w-28 px-4 py-3">Level</th>
                                            <th className="px-4 py-3">Message &amp; Details</th>
                                            <th className="w-28 px-4 py-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {systemLogs && systemLogs.entries.length > 0 ? (
                                            systemLogs.entries.map((entry) => (
                                                <tr key={entry.id} style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                                                    <td className="px-4 py-3 align-top text-xs whitespace-nowrap" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                        <div>{entry.timestamp}</div>
                                                        <div className="mt-0.5 text-[10px] opacity-75">{entry.environment}</div>
                                                    </td>
                                                    <td className="px-4 py-3 align-top">
                                                        <LogLevelBadge level={entry.level} />
                                                    </td>
                                                    <td className="max-w-xl px-4 py-3 align-top">
                                                        <p className="line-clamp-2 text-xs break-all" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-ink)' }}>
                                                            {entry.message}
                                                        </p>
                                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                            {entry.has_stack_trace && (
                                                                <span className="eu-badge" data-variant="emergency">
                                                                    Stack Trace
                                                                </span>
                                                            )}
                                                            {entry.context && (
                                                                <span className="eu-badge" data-variant="blue">
                                                                    JSON Context
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-right align-top">
                                                        <button
                                                            type="button"
                                                            className="eu-btn"
                                                            style={{ padding: '4px 10px', fontSize: '11px' }}
                                                            onClick={() => {
                                                                playSfx('click');
                                                                setSelectedEntry(entry);
                                                            }}
                                                        >
                                                            <EyeIcon className="size-3.5" />
                                                            Detail
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={4} className="px-4 py-12 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                                    Tidak ada log entry yang cocok dengan filter saat ini.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {systemLogs && systemLogs.meta.last_page > 1 && (
                                <div
                                    className="flex flex-col items-center justify-between gap-2 px-4 py-3 sm:flex-row"
                                    style={{ borderTop: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}
                                >
                                    <div className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                        Menampilkan {systemLogs.meta.from} - {systemLogs.meta.to} dari {systemLogs.meta.total} entries
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            className="eu-btn"
                                            style={{ padding: '4px 10px', fontSize: '11px' }}
                                            disabled={systemLogs.meta.current_page <= 1}
                                            onClick={() => navigateWithParams({ page: systemLogs.meta.current_page - 1 })}
                                        >
                                            Previous
                                        </button>
                                        <span className="text-xs font-medium" style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                            Page {systemLogs.meta.current_page} / {systemLogs.meta.last_page}
                                        </span>
                                        <button
                                            type="button"
                                            className="eu-btn"
                                            style={{ padding: '4px 10px', fontSize: '11px' }}
                                            disabled={systemLogs.meta.current_page >= systemLogs.meta.last_page}
                                            onClick={() => navigateWithParams({ page: systemLogs.meta.current_page + 1 })}
                                        >
                                            Next
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </TabsPanel>

                    {/* GATEWAY & API LOGS TAB */}
                    <TabsPanel value="gateway" className="space-y-4">
                        <div className="p-4" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    navigateWithParams({ tab: 'gateway', page: 1 });
                                }}
                                className="flex flex-col gap-3 md:flex-row md:items-center"
                            >
                                <div className="w-full md:w-44">
                                    <EvaSelect
                                        value={status}
                                        onValueChange={(value) => {
                                            setStatus(value);
                                            navigateWithParams({ tab: 'gateway', status: value === 'all' ? undefined : value, page: 1 });
                                        }}
                                    >
                                        <EvaSelectTrigger>
                                            <EvaSelectValue placeholder="Status" />
                                        </EvaSelectTrigger>
                                        <EvaSelectContent>
                                            <EvaSelectItem value="all">Semua Status</EvaSelectItem>
                                            <EvaSelectItem value="success">2xx Success</EvaSelectItem>
                                            <EvaSelectItem value="error">4xx / 5xx Errors</EvaSelectItem>
                                        </EvaSelectContent>
                                    </EvaSelect>
                                </div>

                                <div className="relative flex-1">
                                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" style={{ color: 'var(--eu-muted)' }} />
                                    <input
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Cari path, short URL, IP, atau failure reason..."
                                        className="eu-input h-9 w-full pr-3 pl-9 text-xs"
                                    />
                                </div>

                                <button type="submit" className="eu-btn" data-variant="primary">
                                    Filter
                                </button>
                            </form>
                        </div>

                        <div className="overflow-hidden" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                            <div tabIndex={0} role="region" aria-label="Gateway access logs table" className="max-h-[600px] overflow-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead
                                        className="sticky top-0 z-10 font-mono text-xs tracking-wider uppercase"
                                        style={{ borderBottom: '1px solid var(--eu-border)', background: 'var(--eu-surface-2)', color: 'var(--eu-muted)' }}
                                    >
                                        <tr>
                                            <th className="px-4 py-3">Accessed At</th>
                                            <th className="px-4 py-3">Method &amp; Path</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Duration</th>
                                            <th className="px-4 py-3">Client IP</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {gatewayLogs && gatewayLogs.data.length > 0 ? (
                                            gatewayLogs.data.map((log) => (
                                                <tr key={log.id} style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                                                    <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                        {log.accessed_at}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-2">
                                                            <span className="eu-badge" data-variant="blue">
                                                                {log.http_method}
                                                            </span>
                                                            <span className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-ink)' }}>
                                                                /{log.request_path}
                                                            </span>
                                                        </div>
                                                        {log.failure_reason && (
                                                            <div className="mt-1 text-[11px]" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-alert)' }}>
                                                                Reason: {log.failure_reason}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="eu-badge" data-variant={log.response_status && log.response_status >= 400 ? 'emergency' : 'mint'}>
                                                            {log.response_status ?? '-'}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-xs" style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                                        {log.duration_ms !== null ? `${log.duration_ms} ms` : '-'}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                        {log.ip_address ?? '-'}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="px-4 py-12 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                                    Belum ada log gateway / API yang tercatat.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="p-4" style={{ borderTop: '1px solid var(--eu-border-soft)' }}>
                                <Pagination data={gatewayLogs} itemName="gateway logs" />
                            </div>
                        </div>
                    </TabsPanel>

                    {/* SSO AUTH LOGS TAB */}
                    <TabsPanel value="sso" className="space-y-4">
                        <div className="p-4" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    navigateWithParams({ tab: 'sso', page: 1 });
                                }}
                                className="flex flex-col gap-3 md:flex-row md:items-center"
                            >
                                <div className="w-full md:w-44">
                                    <EvaSelect
                                        value={status}
                                        onValueChange={(value) => {
                                            setStatus(value);
                                            navigateWithParams({ tab: 'sso', status: value === 'all' ? undefined : value, page: 1 });
                                        }}
                                    >
                                        <EvaSelectTrigger>
                                            <EvaSelectValue placeholder="Status" />
                                        </EvaSelectTrigger>
                                        <EvaSelectContent>
                                            <EvaSelectItem value="all">Semua Status</EvaSelectItem>
                                            <EvaSelectItem value="SUCCESS">SUCCESS</EvaSelectItem>
                                            <EvaSelectItem value="FAILURE">FAILURE</EvaSelectItem>
                                        </EvaSelectContent>
                                    </EvaSelect>
                                </div>

                                <div className="relative flex-1">
                                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" style={{ color: 'var(--eu-muted)' }} />
                                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari aplikasi SSO atau IP..." className="eu-input h-9 w-full pr-3 pl-9 text-xs" />
                                </div>

                                <button type="submit" className="eu-btn" data-variant="primary">
                                    Filter
                                </button>
                            </form>
                        </div>

                        <div className="overflow-hidden" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                            <div tabIndex={0} role="region" aria-label="SSO authentication logs table" className="max-h-[600px] overflow-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead
                                        className="sticky top-0 z-10 font-mono text-xs tracking-wider uppercase"
                                        style={{ borderBottom: '1px solid var(--eu-border)', background: 'var(--eu-surface-2)', color: 'var(--eu-muted)' }}
                                    >
                                        <tr>
                                            <th className="px-4 py-3">Timestamp</th>
                                            <th className="px-4 py-3">Application</th>
                                            <th className="px-4 py-3">User</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">IP Address</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ssoLogs && ssoLogs.data.length > 0 ? (
                                            ssoLogs.data.map((log) => (
                                                <tr key={log.id} style={{ borderBottom: '1px solid var(--eu-border-soft)' }}>
                                                    <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                        {log.created_at}
                                                    </td>
                                                    <td className="px-4 py-3 font-medium">{log.oauth_client?.name ?? log.application_name ?? 'Single Sign-On'}</td>
                                                    <td className="px-4 py-3 text-xs">
                                                        {log.user ? (
                                                            <div>
                                                                <div className="font-medium" style={{ color: 'var(--eu-ink)' }}>
                                                                    {log.user.name}
                                                                </div>
                                                                <div style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>{log.user.email}</div>
                                                            </div>
                                                        ) : (
                                                            <span style={{ color: 'var(--eu-muted)' }}>Unknown user</span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="eu-badge" data-variant={log.status === 'SUCCESS' ? 'mint' : 'emergency'}>
                                                            {log.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                        {log.ip_address ?? '-'}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="px-4 py-12 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                                    Belum ada log autentikasi SSO.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <div className="p-4" style={{ borderTop: '1px solid var(--eu-border-soft)' }}>
                                <Pagination data={ssoLogs} itemName="SSO logs" />
                            </div>
                        </div>
                    </TabsPanel>
                </Tabs>
            </div>
        </>
    );
}
