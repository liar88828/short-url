import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeftIcon, ClockIcon, GlobeIcon, HistoryIcon, LayersIcon, PencilIcon, RefreshCwIcon, SearchIcon, SparklesIcon, TrashIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { destroyLog, edit as itemEdit, logs as logsAction, schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { index as masterIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { CopyButton } from '@/components/copy-button';
import { EvaStatTile } from '@/components/evangelion/sync/stat-tile';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { Pagination } from '@/components/pagination';
import { EvaSelect, EvaSelectContent, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { dashboard } from '@/routes';
import type { ItemShort, PaginatedData, UrlAccessLog } from '@/types';
import GenerateSchemaModal from '../sandbox/sandbox-generate-schema-modal';
import { LogDetailModal, MethodBadge, StatusBadge } from './log-detail-modal';

type Props = {
    itemShort: ItemShort;
    logs: PaginatedData<UrlAccessLog>;
    filters: {
        search: string;
        method: string;
        status: string;
    };
    stats: {
        total: number;
        success: number;
        failed: number;
        avg_duration_ms: number;
    };
};

export default function ItemShortLogs({ itemShort, logs, filters, stats }: Props) {
    const [selectedLog, setSelectedLog] = useState<UrlAccessLog | null>(null);
    const [search, setSearch] = useState(filters.search);
    const [method, setMethod] = useState(filters.method);
    const [status, setStatus] = useState(filters.status);

    // Schema Generator Modal States
    const [isSchemaModalOpen, setIsSchemaModalOpen] = useState(false);
    const [schemaModalSourceLog, setSchemaModalSourceLog] = useState<UrlAccessLog | null>(null);
    const [deletingLogId, setDeletingLogId] = useState<number | null>(null);

    const fullGatewayUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/api/${itemShort.short_url}`;
    const successPct = stats.total > 0 ? Math.round((stats.success / stats.total) * 100) : 0;
    const failedPct = stats.total > 0 ? Math.round((stats.failed / stats.total) * 100) : 0;

    function handleDeleteLog(log: UrlAccessLog) {
        if (!confirm(`Hapus riwayat log #${log.id} (${log.http_method} /${log.sub_path ?? ''})?`)) {
            return;
        }

        setDeletingLogId(log.id);
        router.delete(destroyLog([itemShort.id, log.id]).url, {
            preserveScroll: true,
            onSuccess: () => {
                setDeletingLogId(null);
                toast.success('Log akses berhasil dihapus.');
            },
            onError: () => {
                setDeletingLogId(null);
                toast.error('Gagal menghapus log akses.');
            },
        });
    }

    function openGenerateSchemaModal(log: UrlAccessLog) {
        if (!log.response_payload) {
            toast.error('Log ini tidak memiliki payload respons untuk digenerate.');

            return;
        }

        setSchemaModalSourceLog(log);
        setIsSchemaModalOpen(true);
    }

    function handleApplyFilter(e?: React.FormEvent) {
        if (e) {
            e.preventDefault();
        }

        router.get(
            logsAction(itemShort.id).url,
            {
                search: search || undefined,
                method: method || undefined,
                status: status || undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function handleResetFilter() {
        setSearch('');
        setMethod('');
        setStatus('');
        router.get(logsAction(itemShort.id).url, {}, { preserveState: true, replace: true });
    }

    return (
        <>
            <Head title={`Riwayat Log: ${itemShort.short_name}`} />

            {/* Log Detail Modal */}
            <LogDetailModal log={selectedLog} itemShort={itemShort} onClose={() => setSelectedLog(null)} onOpenGenerateSchemaModal={openGenerateSchemaModal} />

            {/* Schema Generator Dialog */}
            {isSchemaModalOpen && <GenerateSchemaModal mode="log" onOpenChange={setIsSchemaModalOpen} itemShort={itemShort} sourceLog={schemaModalSourceLog} />}

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Top Header */}
                <div className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <Link href={masterIndex().url} className="eu-btn">
                                <ArrowLeftIcon className="size-3.5" />
                                Master URLs
                            </Link>
                            <EvaStatusPlate tone="ok" label="ACCESS LOGS" labelJp="履歴監視" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                /{itemShort.short_url}
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            Riwayat Log Akses
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Riwayat semua panggilan gateway dari client ke <span style={{ color: 'var(--eu-accent)', fontWeight: 600 }}>{itemShort.short_name}</span>
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Link href={itemSchemas(itemShort.id).url} className="eu-btn" data-variant="nominal">
                            <LayersIcon className="size-3.5" />
                            Kelola Schema API
                        </Link>
                        <Link href={itemEdit(itemShort.id).url} className="eu-btn">
                            <PencilIcon className="size-3.5" />
                            Edit Item Short
                        </Link>
                        <button type="button" className="eu-btn" data-variant="primary" onClick={() => router.reload()}>
                            <RefreshCwIcon className="size-3.5" />
                            Refresh Log
                        </button>
                    </div>
                </div>

                {/* Info & Stats Row */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                    <EvaStatTile label="TOTAL PANGGILAN" labelJp="総数" value={stats.total.toLocaleString()} unit="REQ" caption="Semua request" tone="default" />
                    <EvaStatTile label="BERHASIL (2XX/3XX)" labelJp="成功" value={stats.success.toLocaleString()} unit={`${successPct}%`} caption="Respons sukses" tone="ok" />
                    <EvaStatTile
                        label="GAGAL / DITOLAK"
                        labelJp="失敗"
                        value={stats.failed.toLocaleString()}
                        unit={`${failedPct}%`}
                        caption="4xx / 5xx / Auth"
                        tone={stats.failed > 0 ? 'alert' : 'default'}
                    />
                    <EvaStatTile label="RATA-RATA LATENSI" labelJp="遅延" value={stats.avg_duration_ms} unit="MS" caption="Durasi eksekusi" tone="default" />
                </div>

                {/* Gateway Details Summary Card */}
                <div className="flex flex-col justify-between gap-4 p-4 md:flex-row md:items-center" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface-2)' }}>
                    <div className="flex flex-col gap-4 text-xs sm:flex-row sm:items-center">
                        <div>
                            <span className="block text-[10px] font-semibold tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                Gateway URL
                            </span>
                            <span style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>{fullGatewayUrl}</span>
                        </div>
                        {itemShort.master_url && (
                            <div className="border-t pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4" style={{ borderColor: 'var(--eu-border-soft)' }}>
                                <span className="block text-[10px] font-semibold tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                    Target Backend
                                </span>
                                <span className="block max-w-[280px] truncate" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                    {itemShort.master_url.original_url}
                                </span>
                            </div>
                        )}
                        {itemShort.allow_method && itemShort.allow_method.length > 0 && (
                            <div className="border-t pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4" style={{ borderColor: 'var(--eu-border-soft)' }}>
                                <span className="block text-[10px] font-semibold tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                    Allowed Methods
                                </span>
                                <div className="mt-0.5 flex gap-1">
                                    {itemShort.allow_method.map((m) => (
                                        <span key={m} className="eu-badge">
                                            {m}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                    <CopyButton text={fullGatewayUrl} label="Salin Gateway URL" />
                </div>

                {/* Filter Toolbar */}
                <form onSubmit={handleApplyFilter} className="flex flex-wrap items-center gap-3 p-3.5" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="relative min-w-[220px] flex-1">
                        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" style={{ color: 'var(--eu-muted)' }} />
                        <input
                            placeholder="Cari sub path, request path, IP, atau alasan..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="eu-input h-9 w-full pr-3 pl-9 text-xs"
                        />
                    </div>

                    <EvaSelect value={method || 'ALL'} onValueChange={(val) => setMethod(val === 'ALL' ? '' : val)}>
                        <EvaSelectTrigger className="h-9 w-full text-xs sm:w-[140px]">
                            <EvaSelectValue placeholder="Semua Method" />
                        </EvaSelectTrigger>
                        <EvaSelectContent>
                            <EvaSelectItem value="ALL">Semua Method</EvaSelectItem>
                            <EvaSelectItem value="GET">GET</EvaSelectItem>
                            <EvaSelectItem value="POST">POST</EvaSelectItem>
                            <EvaSelectItem value="PUT">PUT</EvaSelectItem>
                            <EvaSelectItem value="PATCH">PATCH</EvaSelectItem>
                            <EvaSelectItem value="DELETE">DELETE</EvaSelectItem>
                        </EvaSelectContent>
                    </EvaSelect>

                    <EvaSelect value={status || 'ALL'} onValueChange={(val) => setStatus(val === 'ALL' ? '' : val)}>
                        <EvaSelectTrigger className="h-9 w-full text-xs sm:w-[180px]">
                            <EvaSelectValue placeholder="Semua Status" />
                        </EvaSelectTrigger>
                        <EvaSelectContent>
                            <EvaSelectItem value="ALL">Semua Status</EvaSelectItem>
                            <EvaSelectItem value="success">Berhasil (2xx/3xx)</EvaSelectItem>
                            <EvaSelectItem value="failed">Gagal / Ditolak (4xx/5xx/Auth)</EvaSelectItem>
                        </EvaSelectContent>
                    </EvaSelect>

                    <button type="submit" className="eu-btn" data-variant="primary">
                        Filter
                    </button>

                    {(search || method || status) && (
                        <button type="button" className="eu-btn" onClick={handleResetFilter}>
                            Reset
                        </button>
                    )}
                </form>

                {/* Logs Table Card */}
                <div className="overflow-hidden" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <EvaTable className="w-full text-xs">
                        <EvaTableHeader className="font-mono text-[10px] tracking-wider uppercase" style={{ background: 'var(--eu-surface-2)' }}>
                            <EvaTableRow style={{ borderColor: 'var(--eu-border-soft)' }}>
                                <EvaTableHead className="px-4 py-3 font-semibold">Waktu Akses</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 font-semibold">Method</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 font-semibold">Sub Path</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 font-semibold">Status</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 font-semibold">Durasi</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 font-semibold">IP Address</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 font-semibold">Sumber / Schema</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 text-right font-semibold">Aksi</EvaTableHead>
                            </EvaTableRow>
                        </EvaTableHeader>
                        <EvaTableBody>
                            {logs.data.length === 0 ? (
                                <EvaTableRow>
                                    <EvaTableCell colSpan={8} className="py-12 text-center" style={{ color: 'var(--eu-muted)' }}>
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <HistoryIcon className="size-8 opacity-50" style={{ color: 'var(--eu-accent)' }} />
                                            <p className="text-sm font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                                Belum ada riwayat akses log
                                            </p>
                                            <p className="max-w-sm text-xs">
                                                Ketika gateway URL <code className="font-mono">/api/{itemShort.short_url}</code> dipanggil oleh client, catatannya akan otomatis muncul di sini.
                                            </p>
                                        </div>
                                    </EvaTableCell>
                                </EvaTableRow>
                            ) : (
                                logs.data.map((log) => (
                                    <EvaTableRow key={log.id} style={{ borderColor: 'var(--eu-border-soft)' }}>
                                        <EvaTableCell className="px-4 py-3 whitespace-nowrap" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            <div className="flex items-center gap-1.5">
                                                <ClockIcon className="size-3" />
                                                {new Date(log.accessed_at).toLocaleString('id-ID', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                    second: '2-digit',
                                                })}
                                            </div>
                                        </EvaTableCell>

                                        <EvaTableCell className="px-4 py-3 whitespace-nowrap">
                                            <MethodBadge method={log.http_method} />
                                        </EvaTableCell>

                                        <EvaTableCell className="px-4 py-3" style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                            <div className="flex max-w-[260px] items-center gap-1.5 truncate" title={log.sub_path ? `/${log.sub_path}` : '/'}>
                                                <span className="font-medium" style={{ color: 'var(--eu-ink)' }}>
                                                    {log.sub_path ? `/${log.sub_path}` : '/'}
                                                </span>
                                                {log.query_string && (
                                                    <span className="truncate text-[11px]" style={{ color: 'var(--eu-muted)' }}>
                                                        ?{log.query_string}
                                                    </span>
                                                )}
                                            </div>
                                        </EvaTableCell>

                                        <EvaTableCell className="px-4 py-3 whitespace-nowrap">
                                            <StatusBadge status={log.response_status} failureReason={log.failure_reason} />
                                        </EvaTableCell>

                                        <EvaTableCell className="px-4 py-3 whitespace-nowrap" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            {log.duration_ms !== null ? `${log.duration_ms} ms` : '-'}
                                        </EvaTableCell>

                                        <EvaTableCell className="px-4 py-3 whitespace-nowrap" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            {log.ip_address ?? '-'}
                                        </EvaTableCell>

                                        <EvaTableCell className="px-4 py-3 whitespace-nowrap">
                                            {log.schema_payload ? (
                                                <span
                                                    className="eu-badge"
                                                    data-variant="mint"
                                                    title={log.schema_payload.label ? `Schema Validated: ${log.schema_payload.label}` : 'Real Source + Schema'}
                                                >
                                                    <LayersIcon className="mr-1 size-3" />
                                                    Real (Schema)
                                                </span>
                                            ) : (
                                                <span className="eu-badge" data-variant="blue" title="Real Source (Tanpa Relasi Schema)">
                                                    <GlobeIcon className="mr-1 size-3" />
                                                    Real Direct
                                                </span>
                                            )}
                                        </EvaTableCell>

                                        <EvaTableCell className="px-4 py-3 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button type="button" className="eu-btn" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => setSelectedLog(log)}>
                                                    Detail &amp; Payload
                                                </button>

                                                <button
                                                    type="button"
                                                    className="eu-btn"
                                                    data-variant="nominal"
                                                    style={{ padding: '4px 10px', fontSize: '11px' }}
                                                    onClick={() => openGenerateSchemaModal(log)}
                                                    title="Buat Schema dari Log Ini"
                                                >
                                                    <SparklesIcon className="size-3.5" />
                                                    Generate Schema
                                                </button>

                                                <button
                                                    type="button"
                                                    className="eu-btn"
                                                    data-variant="emergency"
                                                    style={{ padding: '4px 8px' }}
                                                    disabled={deletingLogId === log.id}
                                                    onClick={() => handleDeleteLog(log)}
                                                    title="Hapus Log"
                                                >
                                                    <TrashIcon className="size-3.5" />
                                                </button>
                                            </div>
                                        </EvaTableCell>
                                    </EvaTableRow>
                                ))
                            )}
                        </EvaTableBody>
                    </EvaTable>

                    {/* Pagination */}
                    <div className="p-4" style={{ borderTop: '1px solid var(--eu-border-soft)' }}>
                        <Pagination data={logs} itemName="log" />
                    </div>
                </div>
            </div>
        </>
    );
}

ItemShortLogs.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Master & Short URLs', href: masterIndex().url },
        { title: 'Log Akses', href: '#' },
    ],
};
