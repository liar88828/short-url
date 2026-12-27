import { Head, router } from '@inertiajs/react';
import { ActivityIcon, AlertTriangleIcon, CheckCircle2Icon, RefreshCwIcon, RotateCcwIcon, SendIcon, Trash2Icon, ZapIcon } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import ObservabilityErrorLogsController, { destroy, index, ping, resolve, testError } from '@/actions/App/Http/Controllers/ObservabilityErrorLogsController';
import { EvaBadge } from '@/components/evangelion/badge';
import { EvaButton } from '@/components/evangelion/button';
import { EvaInput, EvaInputSearch } from '@/components/evangelion/input';
import { EvaSelect, EvaSelectContent, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { EvaStatTile } from '@/components/evangelion/sync/stat-tile';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { Pagination } from '@/components/pagination';
import { readXsrfToken } from '@/lib/utils';
import type { PaginatedData } from '@/types';

type ErrorLogRow = {
    id: number;
    app: string | null;
    class: string;
    message: string;
    file: string;
    line: number;
    count: number;
    url: string | null;
    method: string | null;
    ip: string | null;
    context: Record<string, unknown> | null;
    resolved_at: string | null;
    created_at: string | null;
};

type PingResult = {
    ok: boolean;
    status_code: number;
    latency_ms: number;
    endpoint: string;
    payload: Record<string, unknown> | null;
};

type Props = {
    logs: PaginatedData<ErrorLogRow>;
    filters: {
        status: string;
        search: string;
    };
    summary: {
        total: number;
        unresolved: number;
        resolved: number;
        firebase_enabled: boolean;
        firebase_topic: string;
        api_prefix: string;
        api_key_configured: boolean;
    };
};

export default function ObservabilityErrorsIndex({ logs, filters, summary }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [statusFilter, setStatusFilter] = useState(filters.status);
    const [pinging, setPinging] = useState(false);
    const [pingResult, setPingResult] = useState<PingResult | null>(null);

    const [testLevel, setTestLevel] = useState('error');
    const [testMessage, setTestMessage] = useState('Example gateway error from Observability UI');
    const [sendingTest, setSendingTest] = useState(false);

    function applyFilters(nextStatus = statusFilter, nextSearch = search) {
        router.get(
            index().url,
            {
                status: nextStatus === 'all' ? undefined : nextStatus,
                search: nextSearch.trim() === '' ? undefined : nextSearch.trim(),
            },
            { preserveState: true, replace: true },
        );
    }

    async function handlePing() {
        if (pinging) {
            toast.info('Ping check is already running.');

            return;
        }

        setPinging(true);

        try {
            const response = await fetch(ping().url, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': readXsrfToken(),
                },
            });

            const data = (await response.json()) as PingResult;
            setPingResult(data);

            if (data.ok) {
                toast.success(`Error-Redirect API OK (${data.status_code}) in ${data.latency_ms}ms`);
            } else {
                toast.error(`Error-Redirect API returned HTTP ${data.status_code}`);
            }
        } catch {
            toast.error('Failed to reach Error-Redirect ping endpoint.');
        } finally {
            setPinging(false);
        }
    }

    function submitTest(mode: 'message' | 'exception') {
        if (sendingTest) {
            toast.info('Sending test error...');

            return;
        }

        if (testMessage.trim() === '') {
            toast.error('Please enter an example error message.');

            return;
        }

        setSendingTest(true);

        router.post(
            testError().url,
            {
                level: testLevel,
                message: testMessage.trim(),
                mode,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(mode === 'exception' ? 'Sample RuntimeException recorded.' : 'Example error message recorded.');
                },
                onError: () => {
                    toast.error('Failed to record example error message.');
                },
                onFinish: () => {
                    setSendingTest(false);
                },
            },
        );
    }

    function handleTestFormSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        submitTest('message');
    }

    return (
        <>
            <Head title="Error Logs — Observability" />

            <div className="flex flex-col gap-6 p-6">
                {/* Header */}
                <div
                    className="flex flex-wrap items-center justify-between gap-4 p-5"
                    style={{
                        border: '1px solid var(--eu-border)',
                        background: 'var(--eu-surface)',
                    }}
                >
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2.5">
                            <EvaStatusPlate tone={summary.api_key_configured ? 'ok' : 'warn'} label={summary.api_key_configured ? 'ERROR REDIRECT // READY' : 'API KEY MISSING'} live={false} />
                            <EvaBadge variant={summary.firebase_enabled ? 'mint' : 'default'}>{summary.firebase_enabled ? `FCM: ${summary.firebase_topic}` : 'FCM DISABLED'}</EvaBadge>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            Error Logs &amp; Diagnostics
                        </h1>
                        <p className="text-xs" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-mono), monospace' }}>
                            Endpoint: {summary.api_prefix} · Ping API health, trigger sample errors, and resolve recorded exceptions.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <EvaButton type="button" variant="primary" size="sm" onClick={() => void handlePing()} disabled={pinging}>
                            <ActivityIcon className="size-3.5" />
                            {pinging ? 'Pinging...' : 'Ping API'}
                        </EvaButton>
                        <EvaButton type="button" variant="monolith" size="sm" onClick={() => router.reload({ only: ['logs', 'summary'] })}>
                            <RefreshCwIcon className="size-3.5" />
                            Refresh
                        </EvaButton>
                    </div>
                </div>

                {/* Ping Result Banner */}
                {pingResult && (
                    <div
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                        style={{
                            border: `1px solid ${pingResult.ok ? 'var(--eu-mint)' : 'var(--eu-alert)'}`,
                            background: 'var(--eu-surface-2)',
                            fontFamily: 'var(--eva-mono), monospace',
                        }}
                    >
                        <div className="flex items-center gap-2">
                            <EvaBadge variant={pingResult.ok ? 'mint' : 'emergency'}>{pingResult.ok ? `HTTP ${pingResult.status_code}` : `ERR ${pingResult.status_code}`}</EvaBadge>
                            <span style={{ color: 'var(--eu-ink)' }}>
                                GET {pingResult.endpoint} · {pingResult.latency_ms}ms
                            </span>
                        </div>
                        <span className="truncate" style={{ color: 'var(--eu-muted)' }}>
                            {pingResult.payload ? JSON.stringify(pingResult.payload) : 'No JSON payload'}
                        </span>
                    </div>
                )}

                {/* Summary Tiles */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <EvaStatTile label="Total Recorded" value={summary.total} tone="warn" />
                    <EvaStatTile label="Unresolved" value={summary.unresolved} tone={summary.unresolved > 0 ? 'alert' : 'ok'} />
                    <EvaStatTile label="Resolved" value={summary.resolved} tone="ok" />
                </div>

                {/* Example Error Message Tester */}
                <form
                    onSubmit={handleTestFormSubmit}
                    className="flex flex-col gap-3 p-4"
                    style={{
                        border: '1px solid var(--eu-border)',
                        background: 'var(--eu-surface)',
                    }}
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--eu-accent)', fontFamily: 'var(--eva-telop), sans-serif' }}>
                            <AlertTriangleIcon className="size-4" />
                            Send Example Error Message
                        </span>
                        <span className="font-mono text-[11px]" style={{ color: 'var(--eu-muted)' }}>
                            Writes to error_logs &amp; triggers FCM if enabled
                        </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-[160px_1fr_auto_auto]">
                        <EvaSelect value={testLevel} onValueChange={setTestLevel}>
                            <EvaSelectTrigger>
                                <EvaSelectValue placeholder="Level" />
                            </EvaSelectTrigger>
                            <EvaSelectContent>
                                <EvaSelectItem value="error">ERROR</EvaSelectItem>
                                <EvaSelectItem value="critical">CRITICAL</EvaSelectItem>
                                <EvaSelectItem value="warning">WARNING</EvaSelectItem>
                                <EvaSelectItem value="notice">NOTICE</EvaSelectItem>
                                <EvaSelectItem value="info">INFO</EvaSelectItem>
                                <EvaSelectItem value="debug">DEBUG</EvaSelectItem>
                            </EvaSelectContent>
                        </EvaSelect>

                        <EvaInput value={testMessage} onChange={(e) => setTestMessage(e.target.value)} placeholder="Enter example error message..." className="h-9 text-sm" />

                        <EvaButton type="submit" variant="primary" size="sm" disabled={sendingTest}>
                            <SendIcon className="size-3.5" />
                            Send Message
                        </EvaButton>

                        <EvaButton type="button" variant="monolith" size="sm" onClick={() => submitTest('exception')} disabled={sendingTest}>
                            <ZapIcon className="size-3.5" />
                            Throw Exception
                        </EvaButton>
                    </div>
                </form>

                {/* Filters & Table */}
                <div
                    className="flex flex-col gap-4 p-4"
                    style={{
                        border: '1px solid var(--eu-border)',
                        background: 'var(--eu-surface)',
                    }}
                >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="w-full max-w-sm">
                            <EvaInputSearch
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        applyFilters(statusFilter, search);
                                    }
                                }}
                                placeholder="Search message, class, or file..."
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <EvaSelect
                                value={statusFilter}
                                onValueChange={(value) => {
                                    setStatusFilter(value);
                                    applyFilters(value, search);
                                }}
                            >
                                <EvaSelectTrigger className="w-40">
                                    <EvaSelectValue placeholder="Status" />
                                </EvaSelectTrigger>
                                <EvaSelectContent>
                                    <EvaSelectItem value="all">All Status</EvaSelectItem>
                                    <EvaSelectItem value="unresolved">Unresolved</EvaSelectItem>
                                    <EvaSelectItem value="resolved">Resolved</EvaSelectItem>
                                </EvaSelectContent>
                            </EvaSelect>

                            <EvaButton type="button" variant="monolith" size="sm" onClick={() => applyFilters(statusFilter, search)}>
                                Filter
                            </EvaButton>
                        </div>
                    </div>

                    <EvaTable>
                        <EvaTableHeader>
                            <EvaTableRow>
                                <EvaTableHead>ID</EvaTableHead>
                                <EvaTableHead>Class</EvaTableHead>
                                <EvaTableHead>Message</EvaTableHead>
                                <EvaTableHead>Location</EvaTableHead>
                                <EvaTableHead>Count</EvaTableHead>
                                <EvaTableHead>Status</EvaTableHead>
                                <EvaTableHead className="text-right">Actions</EvaTableHead>
                            </EvaTableRow>
                        </EvaTableHeader>
                        <EvaTableBody>
                            {logs.data.length === 0 ? (
                                <EvaTableRow>
                                    <EvaTableCell colSpan={7} className="py-10 text-center font-mono text-xs" style={{ color: 'var(--eu-muted)' }}>
                                        No error logs recorded yet. Click &quot;Send Message&quot; or &quot;Throw Exception&quot; above to test.
                                    </EvaTableCell>
                                </EvaTableRow>
                            ) : (
                                logs.data.map((log) => (
                                    <EvaTableRow key={log.id}>
                                        <EvaTableCell className="font-mono text-xs">#{log.id}</EvaTableCell>
                                        <EvaTableCell className="max-w-[180px] truncate font-mono text-xs" style={{ color: 'var(--eu-accent)' }}>
                                            {log.class}
                                        </EvaTableCell>
                                        <EvaTableCell className="max-w-[320px] truncate text-xs">{log.message}</EvaTableCell>
                                        <EvaTableCell className="max-w-[220px] truncate font-mono text-[11px]" style={{ color: 'var(--eu-muted)' }}>
                                            {log.file}:{log.line}
                                        </EvaTableCell>
                                        <EvaTableCell>
                                            <EvaBadge variant="default">{log.count}x</EvaBadge>
                                        </EvaTableCell>
                                        <EvaTableCell>
                                            <EvaBadge variant={log.resolved_at ? 'mint' : 'emergency'}>{log.resolved_at ? 'RESOLVED' : 'UNRESOLVED'}</EvaBadge>
                                        </EvaTableCell>
                                        <EvaTableCell className="text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <EvaButton
                                                    type="button"
                                                    variant="monolith"
                                                    size="sm"
                                                    onClick={() => router.patch(resolve(log.id).url, {}, { preserveScroll: true })}
                                                    title={log.resolved_at ? 'Reopen' : 'Resolve'}
                                                >
                                                    {log.resolved_at ? <RotateCcwIcon className="size-3.5" /> : <CheckCircle2Icon className="size-3.5" />}
                                                </EvaButton>
                                                <EvaButton type="button" variant="monolith" size="sm" onClick={() => router.delete(destroy(log.id).url, { preserveScroll: true })} title="Delete">
                                                    <Trash2Icon className="size-3.5" />
                                                </EvaButton>
                                            </div>
                                        </EvaTableCell>
                                    </EvaTableRow>
                                ))
                            )}
                        </EvaTableBody>
                    </EvaTable>

                    <Pagination links={logs.links} />
                </div>
            </div>
        </>
    );
}

ObservabilityErrorsIndex.layout = {
    breadcrumbs: [
        { title: 'Observability', href: '#' },
        { title: 'Error Logs', href: ObservabilityErrorLogsController.index().url },
    ],
};
