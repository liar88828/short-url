import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { index as schemasIndex, destroy as destroySchemaPayload, toggleMock as toggleSchemaMock } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { schemas as itemSchemas, logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { sandbox } from '@/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { CopyButton } from '@/components/copy-button';
import { Pagination } from '@/components/pagination';
import { SchemaPayloadModal } from '@/pages/schemas/schema-payload-modal';
import { LogDetailModal } from '@/pages/item-shorts/log-detail-modal';
import { GenerateSchemaModal } from '@/pages/item-shorts/generate-schema-modal';
import type { UrlAccessLog } from '@/pages/item-shorts/log-detail-modal';
import type { UrlAccessLog as GenerateSourceLog } from '@/pages/item-shorts/generate-schema-modal';
import { generateFakeDataFromSchema, detectMockRowCount } from '@/lib/json-schema';
import { toast } from 'sonner';
import
{
    SparklesIcon,
    FileCodeIcon,
    PlusIcon,
    PencilIcon,
    TrashIcon,
    FlaskConicalIcon,
    GlobeIcon,
    SearchIcon,
    LayersIcon,
    CheckCircle2Icon,
    HistoryIcon,
    UserCheckIcon,
    ClockIcon,
    ExternalLinkIcon,
    ServerIcon,
    RefreshCwIcon,
    Wand2Icon,
} from 'lucide-react';
import type { ItemShort, SchemaPayload, PaginatedData } from '@/types';

type Props = {
    schemas: PaginatedData<SchemaPayload>;
    itemShorts: ItemShort[];
    filters: {
        search: string;
        method: string;
        item_short_id: string;
        mock_status: string;
    };
    stats: {
        total: number;
        mock_enabled: number;
        validated: number;
        total_hits: number;
    };
};

function MethodBadge ( { method }: { method: string } )
{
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
            className={ `inline-flex items-center font-mono text-[11px] font-semibold px-2 py-0.5 rounded border ${ colors[ m ] ?? 'bg-muted text-muted-foreground border-border'
                }` }
        >
            { m }
        </span>
    );
}

export default function SchemasIndex ( { schemas, itemShorts, filters, stats }: Props )
{
    const [ modalOpen, setModalOpen ] = useState( false );
    const [ editingSchema, setEditingSchema ] = useState<SchemaPayload | null>( null );
    const [ selectedItemShort, setSelectedItemShort ] = useState<ItemShort | null>( null );
    const [ deletingId, setDeletingId ] = useState<number | null>( null );
    const [ togglingId, setTogglingId ] = useState<number | null>( null );

    const [ selectedLog, setSelectedLog ] = useState<UrlAccessLog | null>( null );
    const [ logItemShort, setLogItemShort ] = useState<ItemShort | null>( null );
    const [ isSchemaModalOpen, setIsSchemaModalOpen ] = useState( false );
    const [ schemaModalSourceLog, setSchemaModalSourceLog ] = useState<GenerateSourceLog | null>( null );

    const openGenerateSchemaModal = ( log: UrlAccessLog ) =>
    {
        setSelectedLog( null );
        setSchemaModalSourceLog( {
            id: log.id,
            item_short_id: log.item_short_id ?? logItemShort?.id ?? 0,
            http_method: log.http_method,
            sub_path: log.sub_path,
            request_ip: log.ip_address ?? '127.0.0.1',
            request_user_agent: log.user_agent,
            request_headers: null,
            request_payload: null,
            response_status: log.response_status,
            response_headers: null,
            response_payload: log.response_payload,
            response_duration_ms: log.duration_ms,
            failure_reason: log.failure_reason,
            accessed_at: log.accessed_at,
        } );
        setIsSchemaModalOpen( true );
    };

    const openGenerateSchemaForSchema = ( schema: SchemaPayload ) =>
    {
        const parentItem = itemShorts.find( ( i ) => i.id === schema.item_short_id ) ?? schema.item_short ?? null;
        if ( !parentItem ) return;
        setLogItemShort( parentItem );
        setSchemaModalSourceLog( {
            id: 0,
            item_short_id: parentItem.id,
            http_method: schema.http_method,
            sub_path: schema.sub_path,
            request_ip: '127.0.0.1',
            request_user_agent: null,
            request_headers: null,
            request_payload: null,
            response_status: schema.mock_status_code || 200,
            response_headers: null,
            response_payload: schema.mock_response ? JSON.stringify( schema.mock_response, null, 2 ) : null,
            response_duration_ms: null,
            failure_reason: null,
            accessed_at: schema.updated_at || schema.created_at || new Date().toISOString(),
        } );
        setIsSchemaModalOpen( true );
    };

    const [ search, setSearch ] = useState( filters.search );
    const [ method, setMethod ] = useState( filters.method );
    const [ itemShortId, setItemShortId ] = useState( filters.item_short_id );
    const [ mockStatus, setMockStatus ] = useState( filters.mock_status );

    const handleToggleMock = ( schema: SchemaPayload, enableMock: boolean ) =>
    {
        setTogglingId( schema.id );
        const payload: Record<string, unknown> = {
            is_mock_enabled: enableMock,
        };

        // If activating mock for the first time without existing mock_response, generate initial mock data from schema
        if ( enableMock && !schema.mock_response && schema.response_schema )
        {
            payload.mock_response = generateFakeDataFromSchema( schema.response_schema, undefined, 0, 3 );
        }

        router.patch(
            toggleSchemaMock( schema.id ).url,
            payload as never,
            {
                preserveScroll: true,
                onSuccess: () =>
                {
                    setTogglingId( null );
                    toast.success(
                        enableMock
                            ? `Endpoint /${ schema.sub_path || '(root)' } dialihkan ke data Fake / Mock.`
                            : `Endpoint /${ schema.sub_path || '(root)' } dialihkan ke sumber Real / Asli.`
                    );
                },
                onError: () =>
                {
                    setTogglingId( null );
                    toast.error( 'Gagal mengubah mode mock gateway.' );
                },
            }
        );
    };

    const handleUpdateRowCount = ( schema: SchemaPayload, count: number ) =>
    {
        setTogglingId( schema.id );
        const newMockData = generateFakeDataFromSchema( schema.response_schema, undefined, 0, count );
        router.patch(
            toggleSchemaMock( schema.id ).url,
            {
                is_mock_enabled: true,
                mock_response: newMockData,
            } as never,
            {
                preserveScroll: true,
                onSuccess: () =>
                {
                    setTogglingId( null );
                    toast.success( `Data Fake disimpan ke database dengan ${ count } baris data.` );
                },
                onError: () =>
                {
                    setTogglingId( null );
                    toast.error( 'Gagal memperbarui data fake ke database.' );
                },
            }
        );
    };

    const handleToggleFaker = ( schema: SchemaPayload, useFaker: boolean ) =>
    {
        setTogglingId( schema.id );
        router.patch(
            toggleSchemaMock( schema.id ).url,
            {
                is_mock_enabled: schema.is_mock_enabled,
                use_faker: useFaker,
            } as never,
            {
                preserveScroll: true,
                onSuccess: () =>
                {
                    setTogglingId( null );
                    toast.success(
                        useFaker
                            ? `Endpoint /${ schema.sub_path || '(root)' } diatur ke mode Faker Mock Generator.`
                            : `Endpoint /${ schema.sub_path || '(root)' } diatur ke mode Static Mock Response.`
                    );
                },
                onError: () =>
                {
                    setTogglingId( null );
                    toast.error( 'Gagal mengubah mode Faker generator.' );
                },
            }
        );
    };

    const openCreateModal = ( item?: ItemShort ) =>
    {
        setEditingSchema( null );
        setSelectedItemShort( item ?? itemShorts[ 0 ] ?? null );
        setModalOpen( true );
    };

    const openEditModal = ( schema: SchemaPayload ) =>
    {
        setEditingSchema( schema );
        const parentItem = itemShorts.find( ( i ) => i.id === schema.item_short_id ) ?? schema.item_short ?? null;
        setSelectedItemShort( parentItem );
        setModalOpen( true );
    };

    const handleDelete = ( schema: SchemaPayload ) =>
    {
        if ( !confirm( `Hapus skema payload untuk sub-path "/${ schema.sub_path || '(root)' }" (${ schema.http_method })?` ) )
        {
            return;
        }

        setDeletingId( schema.id );
        router.delete( destroySchemaPayload( schema.id ).url, {
            preserveScroll: true,
            onSuccess: () =>
            {
                setDeletingId( null );
                toast.success( 'Schema payload berhasil dihapus' );
            },
            onError: () =>
            {
                setDeletingId( null );
                toast.error( 'Gagal menghapus schema payload' );
            },
        } );
    };

    const handleApplyFilter = ( e?: React.FormEvent ) =>
    {
        if ( e ) e.preventDefault();
        router.get(
            schemasIndex().url,
            {
                search: search || undefined,
                method: method || undefined,
                item_short_id: itemShortId || undefined,
                mock_status: mockStatus || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleResetFilter = () =>
    {
        setSearch( '' );
        setMethod( '' );
        setItemShortId( '' );
        setMockStatus( '' );
        router.get( schemasIndex().url, {}, { preserveState: true, replace: true } );
    };

    return (
        <>
            <Head title="Endpoint Schemas & Mock Gateway" />

            { selectedItemShort && (
                <SchemaPayloadModal
                    open={ modalOpen }
                    onOpenChange={ setModalOpen }
                    onClose={ () =>
                    {
                        setModalOpen( false );
                        setEditingSchema( null );
                    } }
                    itemShort={ selectedItemShort }
                    editingSchema={ editingSchema }
                />
            ) }

            {/* Log Detail Modal */ }
            { logItemShort && (
                <LogDetailModal
                    log={ selectedLog }
                    itemShort={ logItemShort }
                    onClose={ () => setSelectedLog( null ) }
                    onOpenGenerateSchemaModal={ openGenerateSchemaModal }
                />
            ) }

            {/* Schema Generator & Fake Mock Dialog */ }
            { isSchemaModalOpen && logItemShort && (
                <GenerateSchemaModal
                    open={ isSchemaModalOpen }
                    onClose={ () => setIsSchemaModalOpen( false ) }
                    itemShort={ logItemShort }
                    sourceLog={ schemaModalSourceLog }
                />
            ) }

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */ }
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold tracking-tight">Endpoint Schemas &amp; Mock API</h1>
                            <Badge variant="outline" className="text-xs">
                                Draft-07
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-0.5 text-sm">
                            Katalog semua JSON Schema respon dan data mock sintetis yang terdaftar di setiap gateway URL endpoint.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" asChild size="sm">
                            <Link href={ sandbox().url }>
                                <FlaskConicalIcon className="mr-1.5 h-4 w-4 text-primary" />
                                Buka Sandbox API
                            </Link>
                        </Button>
                        <Button
                            size="sm"
                            disabled={ itemShorts.length === 0 }
                            onClick={ () => openCreateModal() }
                            className="bg-primary hover:bg-primary/90"
                        >
                            <PlusIcon className="mr-1.5 h-4 w-4" />
                            Tambah Schema Endpoint
                        </Button>
                    </div>
                </div>

                {/* Stats Grid */ }
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl border bg-card shadow-sm flex flex-col justify-between gap-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <FileCodeIcon className="h-3.5 w-3.5 text-primary" />
                            Total Schema Terdaftar
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight">{ stats.total.toLocaleString() }</span>
                            <span className="text-xs text-muted-foreground">endpoint</span>
                        </div>
                    </div>

                    <div className="p-4 rounded-xl border bg-card shadow-sm flex flex-col justify-between gap-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <SparklesIcon className="h-3.5 w-3.5 text-emerald-500" />
                            Mock Gateway Aktif
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                                { stats.mock_enabled.toLocaleString() }
                            </span>
                            <span className="text-xs text-muted-foreground">
                                { stats.total > 0 ? `(${ Math.round( ( stats.mock_enabled / stats.total ) * 100 ) }%)` : '' }
                            </span>
                        </div>
                    </div>

                    <div className="p-4 rounded-xl border bg-card shadow-sm flex flex-col justify-between gap-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <CheckCircle2Icon className="h-3.5 w-3.5 text-blue-500" />
                            Terverifikasi (Validated)
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight text-blue-600 dark:text-blue-400">
                                { stats.validated.toLocaleString() }
                            </span>
                            <span className="text-xs text-muted-foreground">
                                { stats.total > 0 ? `(${ Math.round( ( stats.validated / stats.total ) * 100 ) }%)` : '' }
                            </span>
                        </div>
                    </div>

                    <div className="p-4 rounded-xl border bg-card shadow-sm flex flex-col justify-between gap-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <HistoryIcon className="h-3.5 w-3.5 text-amber-500" />
                            Total Log Access Hits
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight">{ stats.total_hits.toLocaleString() }</span>
                            <span className="text-xs text-muted-foreground">panggilan</span>
                        </div>
                    </div>
                </div>

                {/* Filter Toolbar */ }
                <form onSubmit={ handleApplyFilter } className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Cari sub path, label, catatan, atau nama short URL..."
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
                        <option value="">Semua HTTP Method</option>
                        <option value="GET">GET</option>
                        <option value="POST">POST</option>
                        <option value="PUT">PUT</option>
                        <option value="PATCH">PATCH</option>
                        <option value="DELETE">DELETE</option>
                    </select>

                    <select
                        value={ itemShortId }
                        onChange={ ( e ) => setItemShortId( e.target.value ) }
                        className="h-9 px-3 rounded-md border bg-background text-xs max-w-[200px]"
                    >
                        <option value="">Semua Short URL Gateway</option>
                        { itemShorts.map( ( i ) => (
                            <option key={ i.id } value={ i.id }>
                                /{ i.short_url } ({ i.short_name })
                            </option>
                        ) ) }
                    </select>

                    <select
                        value={ mockStatus }
                        onChange={ ( e ) => setMockStatus( e.target.value ) }
                        className="h-9 px-3 rounded-md border bg-background text-xs"
                    >
                        <option value="">Semua Status Mock</option>
                        <option value="mock_enabled">Mock Aktif</option>
                        <option value="mock_disabled">Mock Non-Aktif</option>
                        <option value="validated">Terverifikasi</option>
                        <option value="unvalidated">Belum Terverifikasi</option>
                    </select>

                    <Button type="submit" size="sm" className="h-9">
                        Filter
                    </Button>

                    { ( search || method || itemShortId || mockStatus ) && (
                        <Button type="button" variant="ghost" size="sm" onClick={ handleResetFilter } className="h-9 text-xs">
                            Reset
                        </Button>
                    ) }
                </form>

                {/* Schemas List Table */ }
                <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b">
                                <tr>
                                    <th className="py-3 px-4 font-semibold">Gateway &amp; Endpoint</th>
                                    <th className="py-3 px-4 font-semibold">Method</th>
                                    <th className="py-3 px-4 font-semibold">Gateway Switch (Real vs Fake)</th>
                                    <th className="py-3 px-4 font-semibold text-center">Use Faker</th>
                                    <th className="py-3 px-4 font-semibold">Status Schema</th>
                                    <th className="py-3 px-4 font-semibold">Validasi</th>
                                    <th className="py-3 px-4 font-semibold">Log Hits</th>
                                    <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                { schemas.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={ 8 } className="py-12 text-center text-muted-foreground">
                                            <div className="flex flex-col items-center justify-center gap-2">
                                                <FileCodeIcon className="h-8 w-8 text-muted-foreground/50" />
                                                <p className="font-medium text-sm">Belum ada schema payload terdaftar</p>
                                                <p className="text-xs text-muted-foreground max-w-sm">
                                                    Buat schema baru secara manual atau otomatis inferensikan dari respon log akses gateway.
                                                </p>
                                                { itemShorts.length > 0 && (
                                                    <Button size="sm" className="mt-2" onClick={ () => openCreateModal() }>
                                                        <PlusIcon className="mr-1.5 h-4 w-4" />
                                                        Tambah Schema Pertama
                                                    </Button>
                                                ) }
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    schemas.data.map( ( schema ) =>
                                    {
                                        const parentShort = schema.item_short ?? itemShorts.find( ( i ) => i.id === schema.item_short_id );
                                        const callingUrl = `${ typeof window !== 'undefined' ? window.location.origin : '' }/api/${ parentShort?.short_url ?? '' }${ schema.sub_path ? `/${ schema.sub_path }` : ''
                                            }`;

                                        return (
                                            <tr key={ schema.id } className="hover:bg-muted/30 transition-colors">
                                                {/* Gateway & Endpoint */ }
                                                <td className="py-3 px-4">
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex items-center gap-1.5">
                                                            <GlobeIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                                            <Link
                                                                href={ parentShort ? itemSchemas( parentShort.id ).url : '#' }
                                                                className="font-mono text-xs font-semibold text-foreground hover:text-primary transition-colors"
                                                            >
                                                                /{ parentShort?.short_url }
                                                                <span className="text-primary font-bold">
                                                                    { schema.sub_path ? `/${ schema.sub_path }` : ' (root)' }
                                                                </span>
                                                            </Link>
                                                        </div>
                                                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                                            <span className="truncate max-w-[200px]">{ parentShort?.short_name }</span>
                                                            <CopyButton text={ callingUrl } label="Salin URL" />
                                                        </div>
                                                        { schema.label && (
                                                            <span className="text-[11px] font-medium text-foreground mt-0.5">
                                                                { schema.label }
                                                            </span>
                                                        ) }
                                                    </div>
                                                </td>

                                                {/* Method */ }
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <MethodBadge method={ schema.http_method } />
                                                </td>

                                                {/* Gateway Switch (Real vs Fake Mock) */ }
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <div className="flex flex-col gap-2">
                                                        <div className="flex items-center gap-3">
                                                            <Switch
                                                                checked={ Boolean( schema.is_mock_enabled ) }
                                                                disabled={ togglingId === schema.id }
                                                                onCheckedChange={ ( checked ) => handleToggleMock( schema, checked ) }
                                                            />
                                                            <div className="flex flex-col">
                                                                { schema.is_mock_enabled ? (
                                                                    schema.use_faker || Boolean( schema.mock_faker ) ? (
                                                                        <span className="inline-flex items-center gap-1 font-semibold text-[11px] text-purple-600 dark:text-purple-400">
                                                                            <SparklesIcon className="h-3 w-3" />
                                                                            Mock Faker
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-flex items-center gap-1 font-semibold text-[11px] text-indigo-600 dark:text-indigo-400">
                                                                            <FileCodeIcon className="h-3 w-3" />
                                                                            Mock Response
                                                                        </span>
                                                                    )
                                                                ) : (
                                                                    <span className="inline-flex items-center gap-1 font-semibold text-[11px] text-blue-600 dark:text-blue-400">
                                                                        <ServerIcon className="h-3 w-3" />
                                                                        Real / Asli
                                                                    </span>
                                                                ) }
                                                                <span className="text-[10px] text-muted-foreground">
                                                                    { schema.is_mock_enabled
                                                                        ? ( schema.use_faker || Boolean( schema.mock_faker ) ? 'Sajikan data Faker generator' : 'Sajikan data mock response' )
                                                                        : 'Forward ke backend asli' }
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Max Data / Row selector when Fake mode is active */ }
                                                        { schema.is_mock_enabled && (
                                                            <div className="flex items-center gap-1.5 pt-1.5 border-t border-border/40">
                                                                <span className="text-[10px] font-medium text-muted-foreground">Max Data:</span>
                                                                <div className="flex items-center gap-1">
                                                                    { [ 1, 3, 5, 10, 20 ].map( ( count ) =>
                                                                    {
                                                                        const currentCount = detectMockRowCount( schema.mock_response );
                                                                        const isSelected = currentCount === count;
                                                                        return (
                                                                            <button
                                                                                key={ count }
                                                                                type="button"
                                                                                disabled={ togglingId === schema.id }
                                                                                onClick={ () => handleUpdateRowCount( schema, count ) }
                                                                                className={ `px-1.5 py-0.5 text-[10px] rounded font-mono font-medium transition-all ${ isSelected
                                                                                    ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 ring-1 ring-emerald-600/50'
                                                                                    : 'bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
                                                                                    }` }
                                                                                title={ `Simpan ${ count } baris data fake ke database` }
                                                                            >
                                                                                { count }
                                                                            </button>
                                                                        );
                                                                    } ) }
                                                                    <button
                                                                        type="button"
                                                                        disabled={ togglingId === schema.id }
                                                                        onClick={ () => handleUpdateRowCount( schema, detectMockRowCount( schema.mock_response ) || 3 ) }
                                                                        className="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors ml-0.5"
                                                                        title="Acak / Re-generate data fake"
                                                                    >
                                                                        <RefreshCwIcon className={ `h-3 w-3 ${ togglingId === schema.id ? 'animate-spin' : '' }` } />
                                                                    </button>
                                                                    <span className="text-[10px] text-muted-foreground">baris</span>
                                                                </div>
                                                            </div>
                                                        ) }
                                                    </div>
                                                </td>

                                                {/* Use Faker Switch */ }
                                                <td className="py-3 px-4 whitespace-nowrap text-center">
                                                    <div className="inline-flex items-center gap-1.5 justify-center">
                                                        <Switch
                                                            checked={ Boolean( schema.use_faker ) }
                                                            disabled={ togglingId === schema.id }
                                                            onCheckedChange={ ( checked ) => handleToggleFaker( schema, checked ) }
                                                            title={
                                                                schema.use_faker
                                                                    ? 'Faker Generator Aktif (ON): Gateway menyajikan data mock dinamis dari Faker'
                                                                    : 'Faker Non-Aktif (OFF): Gateway menyajikan data mock statis dari response body'
                                                            }
                                                        />
                                                        <span className="text-[10px] font-mono text-muted-foreground">
                                                            { schema.use_faker ? 'ON' : 'OFF' }
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Status Schema */ }
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex items-center gap-1.5">
                                                            <Badge variant="outline" className="text-[10px] font-mono">
                                                                { schema.response_schema ? 'JSON Schema Ready' : 'Tanpa Schema' }
                                                            </Badge>
                                                            { Boolean( schema.mock_response ) && (
                                                                <Badge variant="secondary" className="text-[10px] bg-primary/10 text-primary">
                                                                    Mock Body Ready
                                                                </Badge>
                                                            ) }
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Validasi */ }
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    { schema.validated_at ? (
                                                        <div className="flex flex-col gap-0.5">
                                                            <span className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                                                                <CheckCircle2Icon className="h-3 w-3" />
                                                                Terverifikasi
                                                            </span>
                                                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                                <UserCheckIcon className="h-2.5 w-2.5" />
                                                                { schema.validator?.name ?? 'Admin' }
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground italic">
                                                            <ClockIcon className="h-3 w-3" />
                                                            Belum Diverifikasi
                                                        </span>
                                                    ) }
                                                </td>

                                                {/* Log Hits */ }
                                                <td className="py-3 px-4 whitespace-nowrap font-mono text-muted-foreground">
                                                    { parentShort ? (
                                                        <Link
                                                            href={ itemLogs( parentShort.id ).url }
                                                            className="inline-flex items-center gap-1 text-xs hover:text-primary transition-colors"
                                                            title="Lihat Log Akses untuk Endpoint ini"
                                                        >
                                                            <HistoryIcon className="h-3 w-3" />
                                                            { schema.access_logs_count ?? 0 } hits
                                                        </Link>
                                                    ) : (
                                                        <span>{ schema.access_logs_count ?? 0 } hits</span>
                                                    ) }
                                                </td>

                                                {/* Action buttons */ }
                                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        { parentShort && (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                className="h-7 px-2 text-xs"
                                                                asChild
                                                                title="Test di Sandbox API"
                                                            >
                                                                <Link
                                                                    href={ `${ sandbox().url }?short_id=${ parentShort.id }&sub_path=${ encodeURIComponent(
                                                                        schema.sub_path
                                                                    ) }&method=${ schema.http_method }` }
                                                                >
                                                                    <FlaskConicalIcon className="h-3.5 w-3.5 text-primary" />
                                                                </Link>
                                                            </Button>
                                                        ) }

                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="h-7 px-2 text-xs"
                                                            onClick={ () => openEditModal( schema ) }
                                                            title="Edit Schema"
                                                        >
                                                            <PencilIcon className="h-3.5 w-3.5" />
                                                        </Button>

                                                        { parentShort && (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-7 px-2 text-xs"
                                                                asChild
                                                                title="Buka Halaman Schema Gateway"
                                                            >
                                                                <Link href={ itemSchemas( parentShort.id ).url }>
                                                                    <ExternalLinkIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                                                </Link>
                                                            </Button>
                                                        ) }

                                                        {/* { parentShort && (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                className="h-7 px-2 text-xs bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 dark:text-purple-400 border-purple-500/20"
                                                                onClick={ () => openGenerateSchemaForSchema( schema ) }
                                                                title="Generate Schema & Fake Mock"
                                                            >
                                                                <Wand2Icon className="h-3.5 w-3.5" />
                                                            </Button>
                                                        ) } */}
                                                        <Button variant="ghost" size="sm" asChild title="Riwayat log & payload">
                                                            <Link href={ itemLogs( schema.item_short_id ).url }>
                                                                <HistoryIcon className="h-4 w-4 text-primary" />
                                                            </Link>
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                            disabled={ deletingId === schema.id }
                                                            onClick={ () => handleDelete( schema ) }
                                                            title="Hapus Schema"
                                                        >
                                                            <TrashIcon className="h-3.5 w-3.5" />
                                                        </Button>

                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    } )
                                ) }
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */ }
                    <Pagination data={ schemas } itemName="schema" />
                </div>
            </div>
        </>
    );
}
