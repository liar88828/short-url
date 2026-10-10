import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { destroyLog, edit as itemEdit, logs as logsAction, schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { toggleMock as toggleSchemaMock } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { index as masterIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CopyButton } from '@/components/copy-button';
import { Pagination } from '@/components/pagination';
import { toast } from 'sonner';
import { LogDetailModal, MethodBadge, StatusBadge } from './log-detail-modal';
import {
    ArrowLeftIcon,
    CheckCircle2Icon,
    ClockIcon,
    FileCodeIcon,
    GlobeIcon,
    HistoryIcon,
    LayersIcon,
    PencilIcon,
    RefreshCwIcon,
    SearchIcon,
    SparklesIcon,
    TrashIcon,
    XCircleIcon
} from 'lucide-react';
import { ItemShort, PaginatedData, UrlAccessLog } from '@/types';
import GenerateSchemaModal from '../sandbox/sandbox-generate-schema-modal';

// type MasterUrl = {
//     id: number;
//     original_name: string;
//     original_url: string;
//     original_token?: string;
// };

// type ItemShort = {
//     id: number;
//     master_url_id: number;
//     short_name: string;
//     short_url: string;
//     short_token?: string;
//     allow_method: string[] | null;
//     expired_at: string | null;
//     created_at: string;
//     master_url?: MasterUrl;
// };

type SchemaPayload = {
    id: number;
    sub_path: string;
    http_method: string;
    is_mock_enabled?: boolean;
    mock_enabled?: boolean;
    use_faker?: boolean;
    mock_faker?: unknown | null;
    mock_status_code: number;
    mock_response: string | null;
    label?: string | null;
};

// type UrlAccessLog = {
//     id: number;
//     item_short_id: number | null;
//     short_url: string;
//     sub_path: string | null;
//     http_method: string;
//     target_url: string | null;
//     request_path: string;
//     query_string: string | null;
//     ip_address: string | null;
//     user_agent: string | null;
//     response_status: number | null;
//     response_payload: string | null;
//     failure_reason: string | null;
//     duration_ms: number | null;
//     schema_payload_id: number | null;
//     accessed_at: string;
//     schema_payload?: SchemaPayload | null;
// };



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



export default function ItemShortLogs ( { itemShort, logs, filters, stats }: Props )
{
    const [ selectedLog, setSelectedLog ] = useState<UrlAccessLog | null>( null );
    const [ search, setSearch ] = useState( filters.search );
    const [ method, setMethod ] = useState( filters.method );
    const [ status, setStatus ] = useState( filters.status );

    // Schema Generator & Faker Modal States
    const [ isSchemaModalOpen, setIsSchemaModalOpen ] = useState( false );
    const [ schemaModalSourceLog, setSchemaModalSourceLog ] = useState<UrlAccessLog | null>( null );
    const [ deletingLogId, setDeletingLogId ] = useState<number | null>( null );
    const [ togglingSchemaId, setTogglingSchemaId ] = useState<number | null>( null );

    const fullGatewayUrl = `${ typeof window !== 'undefined' ? window.location.origin : '' }/api/${ itemShort.short_url }`;

    function handleToggleFaker ( schema: SchemaPayload, useFaker: boolean )
    {
        setTogglingSchemaId( schema.id );
        router.patch(
            toggleSchemaMock( schema.id ).url,
            {
                is_mock_enabled: schema.is_mock_enabled ?? schema.mock_enabled ?? true,
                use_faker: useFaker,
            } as never,
            {
                preserveScroll: true,
                onSuccess: () =>
                {
                    setTogglingSchemaId( null );
                    toast.success(
                        useFaker
                            ? `Endpoint /${ schema.sub_path || '(root)' } diatur ke mode Faker Mock Generator.`
                            : `Endpoint /${ schema.sub_path || '(root)' } diatur ke mode Static Mock Response.`
                    );
                },
                onError: () =>
                {
                    setTogglingSchemaId( null );
                    toast.error( 'Gagal mengubah pengaturan Faker generator.' );
                },
            }
        );
    }

    function handleDeleteLog ( log: UrlAccessLog )
    {
        if ( !confirm( `Hapus riwayat log #${ log.id } (${ log.http_method } /${ log.sub_path ?? '' })?` ) )
        {
            return;
        }

        setDeletingLogId( log.id );
        router.delete( destroyLog( [ itemShort.id, log.id ] ).url, {
            preserveScroll: true,
            onSuccess: () =>
            {
                setDeletingLogId( null );
                toast.success( 'Log akses berhasil dihapus.' );
            },
            onError: () =>
            {
                setDeletingLogId( null );
                toast.error( 'Gagal menghapus log akses.' );
            },
        } );
    }

    function openGenerateSchemaModal ( log: UrlAccessLog )
    {
        if ( !log.response_payload )
        {
            toast.error( 'Log ini tidak memiliki payload respons untuk digenerate.' );
            return;
        }
        setSchemaModalSourceLog( log );
        setIsSchemaModalOpen( true );
    }

    function handleApplyFilter ( e?: React.FormEvent )
    {
        if ( e ) e.preventDefault();
        router.get(
            logsAction( itemShort.id ).url,
            {
                search: search || undefined,
                method: method || undefined,
                status: status || undefined,
            },
            { preserveState: true, replace: true }
        );
    }

    function handleResetFilter ()
    {
        setSearch( '' );
        setMethod( '' );
        setStatus( '' );
        router.get( logsAction( itemShort.id ).url, {}, { preserveState: true, replace: true } );
    }

    return (
        <>
            <Head title={`Riwayat Log: ${itemShort.short_name}`} />

            {/* Log Detail Modal */}
            <LogDetailModal
                log={selectedLog}
                itemShort={itemShort}
                onClose={() => setSelectedLog(null)}
                onOpenGenerateSchemaModal={openGenerateSchemaModal}
            />

            {/* Schema Generator & Fake Mock Dialog */ }
            { isSchemaModalOpen && (
                <GenerateSchemaModal
                    mode="log"
                    open={ isSchemaModalOpen }
                    onOpenChange={ setIsSchemaModalOpen }
                    itemShort={ itemShort }
                    sourceLog={ schemaModalSourceLog }
                />
            ) }

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Top Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" asChild>
                            <Link href={masterIndex().url}>
                                <ArrowLeftIcon className="mr-1 h-4 w-4" />
                                Kembali ke Master URLs
                            </Link>
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-bold tracking-tight">
                                    Riwayat Log Akses
                                </h1>
                                <Badge
                                    variant="outline"
                                    className="font-mono text-xs"
                                >
                                    /{itemShort.short_url}
                                </Badge>
                            </div>
                            <p className="mt-0.5 text-sm text-muted-foreground">
                                Riwayat semua panggilan gateway dari client ke{' '}
                                <span className="font-semibold text-foreground">
                                    {itemShort.short_name}
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" asChild>
                            <Link href={itemSchemas(itemShort.id).url}>
                                <LayersIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                                Kelola Schema &amp; Mock API
                            </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                            <Link href={itemEdit(itemShort.id).url}>
                                <PencilIcon className="mr-1.5 h-3.5 w-3.5" />
                                Edit Item Short
                            </Link>
                        </Button>
                        <Button
                            variant="default"
                            size="sm"
                            onClick={() => router.reload()}
                        >
                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5" />
                            Refresh Log
                        </Button>
                    </div>
                </div>

                {/* Info & Stats Row */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                    {/* Total Requests */}
                    <div className="flex flex-col justify-between gap-2 rounded-xl border bg-card p-4 shadow-sm">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <HistoryIcon className="h-3.5 w-3.5 text-primary" />
                            Total Panggilan
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight">
                                {stats.total.toLocaleString()}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                request
                            </span>
                        </div>
                    </div>

                    {/* Success */}
                    <div className="flex flex-col justify-between gap-2 rounded-xl border bg-card p-4 shadow-sm">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <CheckCircle2Icon className="h-3.5 w-3.5 text-emerald-500" />
                            Berhasil (2xx/3xx)
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                                {stats.success.toLocaleString()}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                {stats.total > 0
                                    ? `(${Math.round((stats.success / stats.total) * 100)}%)`
                                    : ''}
                            </span>
                        </div>
                    </div>

                    {/* Failed */}
                    <div className="flex flex-col justify-between gap-2 rounded-xl border bg-card p-4 shadow-sm">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <XCircleIcon className="h-3.5 w-3.5 text-rose-500" />
                            Gagal / Ditolak
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                                {stats.failed.toLocaleString()}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                {stats.total > 0
                                    ? `(${Math.round((stats.failed / stats.total) * 100)}%)`
                                    : ''}
                            </span>
                        </div>
                    </div>

                    {/* Avg Latency */}
                    <div className="flex flex-col justify-between gap-2 rounded-xl border bg-card p-4 shadow-sm">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <ClockIcon className="h-3.5 w-3.5 text-amber-500" />
                            Rata-Rata Latensi
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight">
                                {stats.avg_duration_ms}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                ms
                            </span>
                        </div>
                    </div>
                </div>

                {/* Gateway Details Summary Card */}
                <div className="flex flex-col justify-between gap-4 rounded-xl border bg-muted/30 p-4 md:flex-row md:items-center">
                    <div className="flex flex-col gap-4 text-xs sm:flex-row sm:items-center">
                        <div>
                            <span className="block text-[10px] font-semibold text-muted-foreground uppercase">
                                Gateway URL
                            </span>
                            <span className="font-mono font-medium text-foreground">
                                {fullGatewayUrl}
                            </span>
                        </div>
                        {itemShort.master_url && (
                            <div className="border-t pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                                <span className="block text-[10px] font-semibold text-muted-foreground uppercase">
                                    Target Backend
                                </span>
                                <span className="block max-w-[280px] truncate font-mono text-muted-foreground">
                                    {itemShort.master_url.original_url}
                                </span>
                            </div>
                        )}
                        {itemShort.allow_method &&
                            itemShort.allow_method.length > 0 && (
                                <div className="border-t pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                                    <span className="block text-[10px] font-semibold text-muted-foreground uppercase">
                                        Allowed Methods
                                    </span>
                                    <div className="mt-0.5 flex gap-1">
                                        {itemShort.allow_method.map((m) => (
                                            <Badge
                                                key={m}
                                                variant="secondary"
                                                className="px-1.5 py-0 font-mono text-[10px]"
                                            >
                                                {m}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}
                    </div>
                    <CopyButton
                        text={fullGatewayUrl}
                        label="Salin Gateway URL"
                    />
                </div>

                {/* Filter Toolbar */}
                <form
                    onSubmit={handleApplyFilter}
                    className="flex flex-wrap items-center gap-3"
                >
                    <div className="relative min-w-[220px] flex-1">
                        <SearchIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Cari sub path, request path, IP, atau alasan..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-9 pl-9 text-xs"
                        />
                    </div>

                    <Select value={method || 'ALL'} onValueChange={(val) => setMethod(val === 'ALL' ? '' : val)}>
                        <SelectTrigger className="h-9 text-xs w-full sm:w-[140px]">
                            <SelectValue placeholder="Semua Method" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Semua Method</SelectItem>
                            <SelectItem value="GET">GET</SelectItem>
                            <SelectItem value="POST">POST</SelectItem>
                            <SelectItem value="PUT">PUT</SelectItem>
                            <SelectItem value="PATCH">PATCH</SelectItem>
                            <SelectItem value="DELETE">DELETE</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={status || 'ALL'} onValueChange={(val) => setStatus(val === 'ALL' ? '' : val)}>
                        <SelectTrigger className="h-9 text-xs w-full sm:w-[180px]">
                            <SelectValue placeholder="Semua Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Semua Status</SelectItem>
                            <SelectItem value="success">Berhasil (2xx/3xx)</SelectItem>
                            <SelectItem value="failed">Gagal / Ditolak (4xx/5xx/Auth)</SelectItem>
                        </SelectContent>
                    </Select>

                    <Button type="submit" size="sm" className="h-9">
                        Filter
                    </Button>

                    {(search || method || status) && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleResetFilter}
                            className="h-9 text-xs"
                        >
                            Reset
                        </Button>
                    )}
                </form>

                {/* Logs Table Card */}
                <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <Table className="w-full text-xs">
                        <TableHeader className="border-b bg-muted/50 text-[10px] tracking-wider text-muted-foreground uppercase">
                            <TableRow>
                                <TableHead className="px-4 py-3 font-semibold">
                                    Waktu Akses
                                </TableHead>
                                <TableHead className="px-4 py-3 font-semibold">
                                    Method
                                </TableHead>
                                <TableHead className="px-4 py-3 font-semibold">
                                    Sub Path
                                </TableHead>
                                <TableHead className="px-4 py-3 font-semibold">
                                    Status
                                </TableHead>
                                <TableHead className="px-4 py-3 font-semibold">
                                    Durasi
                                </TableHead>
                                <TableHead className="px-4 py-3 font-semibold">
                                    IP Address
                                </TableHead>
                                <TableHead className="px-4 py-3 font-semibold">
                                    Sumber / Schema
                                </TableHead>
                                <TableHead className="px-4 py-3 text-center font-semibold">
                                    Use Faker
                                </TableHead>
                                <TableHead className="px-4 py-3 text-right font-semibold">
                                    Aksi
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className="divide-y divide-border">
                            {logs.data.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={9}
                                        className="py-12 text-center text-muted-foreground"
                                    >
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <HistoryIcon className="h-8 w-8 text-muted-foreground/50" />
                                            <p className="text-sm font-medium">
                                                Belum ada riwayat akses log
                                            </p>
                                            <p className="max-w-sm text-xs text-muted-foreground">
                                                Ketika gateway URL{' '}
                                                <code className="font-mono">
                                                    /api/
                                                    {itemShort.short_url}
                                                </code>{' '}
                                                dipanggil oleh client,
                                                catatannya akan otomatis
                                                muncul di sini.
                                            </p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                logs.data.map((log) => (
                                    <TableRow
                                        key={log.id}
                                        className="transition-colors hover:bg-muted/30"
                                    >
                                        <TableCell className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                            <div className="flex items-center gap-1.5">
                                                <ClockIcon className="h-3 w-3" />
                                                {new Date(
                                                    log.accessed_at,
                                                ).toLocaleString('id-ID', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                    second: '2-digit',
                                                })}
                                            </div>
                                        </TableCell>

                                        <TableCell className="px-4 py-3 whitespace-nowrap">
                                            <MethodBadge
                                                method={log.http_method}
                                            />
                                        </TableCell>

                                        <TableCell className="px-4 py-3 font-mono">
                                            <div
                                                className="flex max-w-[260px] items-center gap-1.5 truncate"
                                                title={
                                                    log.sub_path
                                                        ? `/${log.sub_path}`
                                                        : '/'
                                                }
                                            >
                                                <span className="font-medium text-foreground">
                                                    {log.sub_path
                                                        ? `/${log.sub_path}`
                                                        : '/'}
                                                </span>
                                                {log.query_string && (
                                                    <span className="truncate text-[11px] text-muted-foreground">
                                                        ?{log.query_string}
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>

                                        <TableCell className="px-4 py-3 whitespace-nowrap">
                                            <StatusBadge
                                                status={log.response_status}
                                                failureReason={
                                                    log.failure_reason
                                                }
                                            />
                                        </TableCell>

                                        <TableCell className="px-4 py-3 font-mono whitespace-nowrap text-muted-foreground">
                                            {log.duration_ms !== null
                                                ? `${log.duration_ms} ms`
                                                : '-'}
                                        </TableCell>

                                        <TableCell className="px-4 py-3 font-mono whitespace-nowrap text-muted-foreground">
                                            {log.ip_address ?? '-'}
                                        </TableCell>

                                        <TableCell className="px-4 py-3 whitespace-nowrap">
                                            {log.schema_payload ? (
                                                log.schema_payload
                                                    .is_mock_enabled ||
                                                log.schema_payload
                                                    .mock_enabled ? (
                                                    log.schema_payload
                                                        .use_faker ||
                                                    Boolean(
                                                        log.schema_payload
                                                            .mock_faker,
                                                    ) ? (
                                                        <span
                                                            className="inline-flex items-center gap-1 rounded border border-purple-500/20 bg-purple-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-purple-600 dark:text-purple-400"
                                                            title={
                                                                log
                                                                    .schema_payload
                                                                    .label
                                                                    ? `Faker Generator: ${log.schema_payload.label}`
                                                                    : 'Faker Mock Dynamic Data'
                                                            }
                                                        >
                                                            <SparklesIcon className="h-3 w-3" />
                                                            Faker Mock
                                                        </span>
                                                    ) : (
                                                        <span
                                                            className="inline-flex items-center gap-1 rounded border border-indigo-500/20 bg-indigo-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400"
                                                            title={
                                                                log
                                                                    .schema_payload
                                                                    .label
                                                                    ? `Mock Response: ${log.schema_payload.label}`
                                                                    : 'Static Mock Response Data'
                                                            }
                                                        >
                                                            <FileCodeIcon className="h-3 w-3" />
                                                            Mock Response
                                                        </span>
                                                    )
                                                ) : (
                                                    <span
                                                        className="inline-flex items-center gap-1 rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400"
                                                        title={
                                                            log
                                                                .schema_payload
                                                                .label
                                                                ? `Schema Validated: ${log.schema_payload.label}`
                                                                : 'Real Source + Schema'
                                                        }
                                                    >
                                                        <LayersIcon className="h-3 w-3 text-emerald-500" />
                                                        Real (Schema)
                                                    </span>
                                                )
                                            ) : (
                                                <span
                                                    className="inline-flex items-center gap-1 rounded border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                                                    title="Real Source (Tanpa Relasi Schema)"
                                                >
                                                    <GlobeIcon className="h-3 w-3 text-muted-foreground" />
                                                    Real Direct
                                                </span>
                                            )}
                                        </TableCell>

                                        <TableCell className="px-4 py-3 text-center whitespace-nowrap">
                                            {log.schema_payload ? (
                                                <div className="inline-flex items-center justify-center gap-1.5">
                                                    <Switch
                                                        checked={Boolean(
                                                            log
                                                                .schema_payload
                                                                .use_faker,
                                                        )}
                                                        disabled={
                                                            togglingSchemaId ===
                                                            log
                                                                .schema_payload
                                                                .id
                                                        }
                                                        onCheckedChange={(
                                                            checked,
                                                        ) =>
                                                            handleToggleFaker(
                                                                log.schema_payload!,
                                                                checked,
                                                            )
                                                        }
                                                        title={
                                                            log
                                                                .schema_payload
                                                                .use_faker
                                                                ? 'Faker Aktif (ON): Gateway menghasilkan data mock dinamis lewat Faker'
                                                                : 'Faker Non-Aktif (OFF): Gateway menyajikan mock statis dari response body'
                                                        }
                                                    />
                                                    <span className="font-mono text-[10px] text-muted-foreground">
                                                        {log.schema_payload
                                                            .use_faker
                                                            ? 'ON'
                                                            : 'OFF'}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="font-mono text-[11px] text-muted-foreground/40">
                                                    -
                                                </span>
                                            )}
                                        </TableCell>

                                        <TableCell className="px-4 py-3 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-7 text-xs"
                                                    onClick={() =>
                                                        setSelectedLog(log)
                                                    }
                                                >
                                                    Detail &amp; Payload
                                                </Button>

                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-7 text-xs"
                                                    onClick={() =>
                                                        openGenerateSchemaModal(
                                                            log,
                                                        )
                                                    }
                                                    title="Buat Schema dari Log Ini"
                                                >
                                                    <SparklesIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                                                    Generate Schema
                                                </Button>

                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                    disabled={
                                                        deletingLogId ===
                                                        log.id
                                                    }
                                                    onClick={() =>
                                                        handleDeleteLog(log)
                                                    }
                                                    title="Hapus Log"
                                                >
                                                    <TrashIcon className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination */}
                    <Pagination data={logs} itemName="log" />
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
