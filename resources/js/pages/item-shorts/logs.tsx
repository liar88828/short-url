import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { logs as logsAction, edit as itemEdit, schemas as itemSchemas, destroyLog } from '@/actions/App/Http/Controllers/ItemShortController';
import { toggleMock as toggleSchemaMock } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { index as masterIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { CopyButton } from '@/components/copy-button';
import { Pagination } from '@/components/pagination';
import { toast } from 'sonner';
import { GenerateSchemaModal } from './generate-schema-modal';
import { LogDetailModal, MethodBadge, StatusBadge, type UrlAccessLog } from './log-detail-modal';
import
{
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowRightLeftIcon,
    CalendarIcon,
    CheckCircle2Icon,
    ClockIcon,
    CopyIcon,
    DicesIcon,
    ExternalLinkIcon,
    FileCodeIcon,
    GlobeIcon,
    HistoryIcon,
    KeyIcon,
    LayersIcon,
    PencilIcon,
    RefreshCwIcon,
    SearchIcon,
    ServerIcon,
    ShieldAlertIcon,
    ShieldCheckIcon,
    SparklesIcon,
    TerminalIcon,
    TrashIcon,
    XCircleIcon,
} from 'lucide-react';

type MasterUrl = {
    id: number;
    original_name: string;
    original_url: string;
    original_token?: string;
};

type ItemShort = {
    id: number;
    master_url_id: number;
    short_name: string;
    short_url: string;
    short_token?: string;
    allow_method: string[] | null;
    expired_at: string | null;
    created_at: string;
    master_url?: MasterUrl;
};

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

type UrlAccessLog = {
    id: number;
    item_short_id: number | null;
    short_url: string;
    sub_path: string | null;
    http_method: string;
    target_url: string | null;
    request_path: string;
    query_string: string | null;
    ip_address: string | null;
    user_agent: string | null;
    response_status: number | null;
    response_payload: string | null;
    failure_reason: string | null;
    duration_ms: number | null;
    schema_payload_id: number | null;
    accessed_at: string;
    schema_payload?: SchemaPayload | null;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedData<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
};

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
            <Head title={ `Riwayat Log: ${ itemShort.short_name }` } />

            {/* Log Detail Modal */ }
            <LogDetailModal
                log={ selectedLog }
                itemShort={ itemShort }
                onClose={ () => setSelectedLog( null ) }
                onOpenGenerateSchemaModal={ openGenerateSchemaModal }
            />

            {/* Schema Generator & Fake Mock Dialog */ }
            <GenerateSchemaModal
                open={ isSchemaModalOpen }
                onClose={ () => setIsSchemaModalOpen( false ) }
                itemShort={ itemShort }
                sourceLog={ schemaModalSourceLog }
            />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Top Header */ }
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" asChild>
                            <Link href={ masterIndex().url }>
                                <ArrowLeftIcon className="mr-1 h-4 w-4" />
                                Kembali ke Master URLs
                            </Link>
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-bold tracking-tight">Riwayat Log Akses</h1>
                                <Badge variant="outline" className="font-mono text-xs">
                                    /{ itemShort.short_url }
                                </Badge>
                            </div>
                            <p className="text-muted-foreground mt-0.5 text-sm">
                                Riwayat semua panggilan gateway dari client ke <span className="font-semibold text-foreground">{ itemShort.short_name }</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" asChild>
                            <Link href={ itemSchemas( itemShort.id ).url }>
                                <LayersIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                                Kelola Schema &amp; Mock API
                            </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                            <Link href={ itemEdit( itemShort.id ).url }>
                                <PencilIcon className="mr-1.5 h-3.5 w-3.5" />
                                Edit Item Short
                            </Link>
                        </Button>
                        <Button variant="default" size="sm" onClick={ () => router.reload() }>
                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5" />
                            Refresh Log
                        </Button>
                    </div>
                </div>

                {/* Info & Stats Row */ }
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Total Requests */ }
                    <div className="p-4 rounded-xl border bg-card shadow-sm flex flex-col justify-between gap-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <HistoryIcon className="h-3.5 w-3.5 text-primary" />
                            Total Panggilan
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight">{ stats.total.toLocaleString() }</span>
                            <span className="text-xs text-muted-foreground">request</span>
                        </div>
                    </div>

                    {/* Success */ }
                    <div className="p-4 rounded-xl border bg-card shadow-sm flex flex-col justify-between gap-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <CheckCircle2Icon className="h-3.5 w-3.5 text-emerald-500" />
                            Berhasil (2xx/3xx)
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                                { stats.success.toLocaleString() }
                            </span>
                            <span className="text-xs text-muted-foreground">
                                { stats.total > 0 ? `(${ Math.round( ( stats.success / stats.total ) * 100 ) }%)` : '' }
                            </span>
                        </div>
                    </div>

                    {/* Failed */ }
                    <div className="p-4 rounded-xl border bg-card shadow-sm flex flex-col justify-between gap-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <XCircleIcon className="h-3.5 w-3.5 text-rose-500" />
                            Gagal / Ditolak
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                                { stats.failed.toLocaleString() }
                            </span>
                            <span className="text-xs text-muted-foreground">
                                { stats.total > 0 ? `(${ Math.round( ( stats.failed / stats.total ) * 100 ) }%)` : '' }
                            </span>
                        </div>
                    </div>

                    {/* Avg Latency */ }
                    <div className="p-4 rounded-xl border bg-card shadow-sm flex flex-col justify-between gap-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <ClockIcon className="h-3.5 w-3.5 text-amber-500" />
                            Rata-Rata Latensi
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight">{ stats.avg_duration_ms }</span>
                            <span className="text-xs text-muted-foreground">ms</span>
                        </div>
                    </div>
                </div>

                {/* Gateway Details Summary Card */ }
                <div className="rounded-xl border bg-muted/30 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-xs">
                        <div>
                            <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Gateway URL</span>
                            <span className="font-mono font-medium text-foreground">{ fullGatewayUrl }</span>
                        </div>
                        { itemShort.master_url && (
                            <div className="border-t sm:border-t-0 sm:border-l sm:pl-4 pt-2 sm:pt-0">
                                <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Target Backend</span>
                                <span className="font-mono text-muted-foreground truncate max-w-[280px] block">
                                    { itemShort.master_url.original_url }
                                </span>
                            </div>
                        ) }
                        { itemShort.allow_method && itemShort.allow_method.length > 0 && (
                            <div className="border-t sm:border-t-0 sm:border-l sm:pl-4 pt-2 sm:pt-0">
                                <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Allowed Methods</span>
                                <div className="flex gap-1 mt-0.5">
                                    { itemShort.allow_method.map( ( m ) => (
                                        <Badge key={ m } variant="secondary" className="text-[10px] px-1.5 py-0 font-mono">
                                            { m }
                                        </Badge>
                                    ) ) }
                                </div>
                            </div>
                        ) }
                    </div>
                    <CopyButton text={ fullGatewayUrl } label="Salin Gateway URL" />
                </div>

                {/* Filter Toolbar */ }
                <form onSubmit={ handleApplyFilter } className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Cari sub path, request path, IP, atau alasan..."
                            value={ search }
                            onChange={ ( e ) => setSearch( e.target.value ) }
                            className="pl-9 h-9 text-xs"
                        />
                    </div>

                    <select
                        value={ method }
                        onChange={ ( e ) => setMethod( e.target.value ) }
                        className="h-9 px-3 rounded-md border bg-background text-xs"
                    >
                        <option value="">Semua Method</option>
                        <option value="GET">GET</option>
                        <option value="POST">POST</option>
                        <option value="PUT">PUT</option>
                        <option value="PATCH">PATCH</option>
                        <option value="DELETE">DELETE</option>
                    </select>

                    <select
                        value={ status }
                        onChange={ ( e ) => setStatus( e.target.value ) }
                        className="h-9 px-3 rounded-md border bg-background text-xs"
                    >
                        <option value="">Semua Status</option>
                        <option value="success">Berhasil (2xx/3xx)</option>
                        <option value="failed">Gagal / Ditolak (4xx/5xx/Auth)</option>
                    </select>

                    <Button type="submit" size="sm" className="h-9">
                        Filter
                    </Button>

                    { ( search || method || status ) && (
                        <Button type="button" variant="ghost" size="sm" onClick={ handleResetFilter } className="h-9 text-xs">
                            Reset
                        </Button>
                    ) }
                </form>

                {/* Logs Table Card */ }
                <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b">
                                <tr>
                                    <th className="py-3 px-4 font-semibold">Waktu Akses</th>
                                    <th className="py-3 px-4 font-semibold">Method</th>
                                    <th className="py-3 px-4 font-semibold">Sub Path</th>
                                    <th className="py-3 px-4 font-semibold">Status</th>
                                    <th className="py-3 px-4 font-semibold">Durasi</th>
                                    <th className="py-3 px-4 font-semibold">IP Address</th>
                                    <th className="py-3 px-4 font-semibold">Sumber / Schema</th>
                                    <th className="py-3 px-4 font-semibold text-center">Use Faker</th>
                                    <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                { logs.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={ 9 } className="py-12 text-center text-muted-foreground">
                                            <div className="flex flex-col items-center justify-center gap-2">
                                                <HistoryIcon className="h-8 w-8 text-muted-foreground/50" />
                                                <p className="font-medium text-sm">Belum ada riwayat akses log</p>
                                                <p className="text-xs text-muted-foreground max-w-sm">
                                                    Ketika gateway URL <code className="font-mono">/api/{ itemShort.short_url }</code> dipanggil oleh client, catatannya akan otomatis muncul di sini.
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    logs.data.map( ( log ) => (
                                        <tr key={ log.id } className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3 px-4 whitespace-nowrap text-muted-foreground">
                                                <div className="flex items-center gap-1.5">
                                                    <ClockIcon className="h-3 w-3" />
                                                    { new Date( log.accessed_at ).toLocaleString( 'id-ID', {
                                                        day: '2-digit',
                                                        month: 'short',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                        second: '2-digit',
                                                    } ) }
                                                </div>
                                            </td>

                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <MethodBadge method={ log.http_method } />
                                            </td>

                                            <td className="py-3 px-4 font-mono">
                                                <div className="flex items-center gap-1.5 max-w-[260px] truncate" title={ log.sub_path ? `/${ log.sub_path }` : '/' }>
                                                    <span className="text-foreground font-medium">
                                                        { log.sub_path ? `/${ log.sub_path }` : '/' }
                                                    </span>
                                                    { log.query_string && (
                                                        <span className="text-muted-foreground text-[11px] truncate">
                                                            ?{ log.query_string }
                                                        </span>
                                                    ) }
                                                </div>
                                            </td>

                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <StatusBadge status={ log.response_status } failureReason={ log.failure_reason } />
                                            </td>

                                            <td className="py-3 px-4 whitespace-nowrap font-mono text-muted-foreground">
                                                { log.duration_ms !== null ? `${ log.duration_ms } ms` : '-' }
                                            </td>

                                            <td className="py-3 px-4 whitespace-nowrap font-mono text-muted-foreground">
                                                { log.ip_address ?? '-' }
                                            </td>

                                            <td className="py-3 px-4 whitespace-nowrap">
                                                { log.schema_payload ? (
                                                    log.schema_payload.is_mock_enabled || log.schema_payload.mock_enabled ? (
                                                        log.schema_payload.use_faker || Boolean( log.schema_payload.mock_faker ) ? (
                                                            <span
                                                                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                                                                title={ log.schema_payload.label ? `Faker Generator: ${ log.schema_payload.label }` : 'Faker Mock Dynamic Data' }
                                                            >
                                                                <SparklesIcon className="h-3 w-3" />
                                                                Faker Mock
                                                            </span>
                                                        ) : (
                                                            <span
                                                                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20"
                                                                title={ log.schema_payload.label ? `Mock Response: ${ log.schema_payload.label }` : 'Static Mock Response Data' }
                                                            >
                                                                <FileCodeIcon className="h-3 w-3" />
                                                                Mock Response
                                                            </span>
                                                        )
                                                    ) : (
                                                        <span
                                                            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                                            title={ log.schema_payload.label ? `Schema Validated: ${ log.schema_payload.label }` : 'Real Source + Schema' }
                                                        >
                                                            <LayersIcon className="h-3 w-3 text-emerald-500" />
                                                            Real (Schema)
                                                        </span>
                                                    )
                                                ) : (
                                                    <span
                                                        className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground px-2 py-0.5 rounded bg-muted/40 border border-border"
                                                        title="Real Source (Tanpa Relasi Schema)"
                                                    >
                                                        <GlobeIcon className="h-3 w-3 text-muted-foreground" />
                                                        Real Direct
                                                    </span>
                                                ) }
                                            </td>

                                            <td className="py-3 px-4 whitespace-nowrap text-center">
                                                { log.schema_payload ? (
                                                    <div className="inline-flex items-center gap-1.5 justify-center">
                                                        <Switch
                                                            checked={ Boolean( log.schema_payload.use_faker ) }
                                                            disabled={ togglingSchemaId === log.schema_payload.id }
                                                            onCheckedChange={ ( checked ) => handleToggleFaker( log.schema_payload!, checked ) }
                                                            title={
                                                                log.schema_payload.use_faker
                                                                    ? 'Faker Aktif (ON): Gateway menghasilkan data mock dinamis lewat Faker'
                                                                    : 'Faker Non-Aktif (OFF): Gateway menyajikan mock statis dari response body'
                                                            }
                                                        />
                                                        <span className="text-[10px] font-mono text-muted-foreground">
                                                            { log.schema_payload.use_faker ? 'ON' : 'OFF' }
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground/40 text-[11px] font-mono">-</span>
                                                ) }
                                            </td>

                                            <td className="py-3 px-4 whitespace-nowrap text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Button
                                                        onClick={ () => setSelectedLog( log ) }
                                                    >
                                                        Detail &amp; Payload
                                                    </Button>

                                                    {/* TODO: implement generate schema based on log */ }
                                                    <Button
                                                        onClick={ () => openGenerateSchemaModal( log ) }
                                                        title="Buat Schema dari Log Ini"
                                                    >
                                                        Generate    <SparklesIcon className="h-3.5 w-3.5" />
                                                    </Button>



                                                    <Button
                                                        variant="destructive"
                                                        disabled={ deletingLogId === log.id }
                                                        onClick={ () => handleDeleteLog( log ) }
                                                        title="Hapus Log"
                                                    >
                                                        Delete <TrashIcon className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ) )
                                ) }
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */ }
                    <Pagination data={ logs } itemName="log" />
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
