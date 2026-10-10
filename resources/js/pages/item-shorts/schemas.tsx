import { useState } from 'react';
import { useSandboxStore } from '@/stores/use-sandbox-store';
import { Head, Link, router } from '@inertiajs/react';
import useSWR from 'swr';
import { dashboard, sandbox } from '@/routes';
import { index as masterIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { logs as itemLogs, schemas as itemSchemas, edit as itemEdit } from '@/actions/App/Http/Controllers/ItemShortController';
import { destroy as destroySchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import GenerateSchemaModal from '@/pages/sandbox/sandbox-generate-schema-modal';
import { toast } from 'sonner';
import
    {
        ArrowLeftIcon,
        SparklesIcon,
        FileCodeIcon,
        PlusIcon,
        PencilIcon,
        TrashIcon,
        RefreshCwIcon,
        HistoryIcon,
        FlaskConicalIcon,
        ServerIcon,
        ShieldCheckIcon,
        GlobeIcon,
        ExternalLinkIcon,
        ClockIcon,
        UserCheckIcon,
        CheckCircle2Icon,
    } from 'lucide-react';
import { fetcher } from '@/lib/fetcher';
import type { ItemShort, SchemaPayload } from '@/types';

type Props = {
    itemShort: ItemShort;
    schemas: SchemaPayload[];
};

export default function ItemShortSchemas ( { itemShort: initialItemShort, schemas: initialSchemas }: Props )
{
    const { data, mutate, isValidating } = useSWR<{ itemShort: ItemShort; schemas: SchemaPayload[] }>(
        `/item-shorts/${initialItemShort.id}/schemas`,
        fetcher,
        {
            fallbackData: { itemShort: initialItemShort, schemas: initialSchemas },
            revalidateOnFocus: true,
        }
    );

    const itemShort = data?.itemShort ?? initialItemShort;
    const schemas = data?.schemas ?? initialSchemas;

    const sandboxStore = useSandboxStore();
    const [ modalOpen, setModalOpen ] = useState( false );
    const [ deletingId, setDeletingId ] = useState<number | null>( null );

    const openCreateModal = () =>
    {
        sandboxStore.setSelectedItemOverride( itemShort );
        sandboxStore.setEditingSchema( null );
        setModalOpen( true );
    };

    const openEditModal = ( schema: SchemaPayload ) =>
    {
        sandboxStore.setSelectedItemOverride( itemShort );
        sandboxStore.setSubPath( schema.sub_path ?? '' );
        sandboxStore.setMethod( schema.http_method as any );
        sandboxStore.setEditingSchema( schema );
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
                mutate();
                toast.success( 'Schema payload berhasil dihapus.' );
            },
            onError: () =>
            {
                setDeletingId( null );
                toast.error( 'Gagal menghapus schema payload.' );
            },
        } );
    };

    const getMethodBadgeClass = ( m: string ) =>
    {
        switch ( m.toUpperCase() )
        {
            case 'GET':
                return 'bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400';
            case 'POST':
                return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400';
            case 'PUT':
                return 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400';
            case 'PATCH':
                return 'bg-purple-500/10 text-purple-600 border-purple-500/20 dark:text-purple-400';
            case 'DELETE':
                return 'bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400';
            default:
                return 'bg-zinc-500/10 text-zinc-600 border-zinc-500/20';
        }
    };

    const activeMockCount = schemas.filter( ( s ) => s.is_mock_enabled && s.mock_response !== null && s.validated_at !== null ).length;
    const validatedCount = schemas.filter( ( s ) => s.validated_at !== null ).length;

    return (
        <>
            <Head title={ `Schema & Mock API: ${ itemShort.short_name }` } />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Top Navigation & Header */ }
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" asChild>
                            <Link href={ masterIndex().url }>
                                <ArrowLeftIcon className="mr-1 h-4 w-4" />
                                Master URLs
                            </Link>
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-bold tracking-tight">Schema Payload &amp; Mock API</h1>
                                <Badge variant="outline" className="font-mono text-xs">
                                    /{ itemShort.short_url }
                                </Badge>
                            </div>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                                Kelola kontrak respons API, validasi skema, dan aktifkan respons tiruan (fake/mock) untuk{ ' ' }
                                <strong className="text-foreground">{ itemShort.short_name }</strong>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <Button variant="outline" size="sm" asChild>
                            <Link href={ itemLogs( itemShort.id ).url }>
                                <HistoryIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                                Riwayat Log
                            </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                            <Link href={ sandbox().url }>
                                <FlaskConicalIcon className="mr-1.5 h-3.5 w-3.5 text-amber-500" />
                                Sandbox Tester
                            </Link>
                        </Button>
                        <Button size="sm" onClick={ openCreateModal } className="bg-primary text-primary-foreground gap-1.5 shadow-xs">
                            <PlusIcon className="h-4 w-4" />
                            Buat Schema / Mock Baru
                        </Button>
                    </div>
                </div>

                {/* Overview Cards */ }
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-xl border bg-card p-4 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">Total Schema</p>
                            <h3 className="text-2xl font-bold mt-1">{ schemas.length }</h3>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Endpoint terdaftar</p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                            <FileCodeIcon className="h-5 w-5" />
                        </div>
                    </div>

                    <div className="rounded-xl border bg-card p-4 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">Mock Aktif</p>
                            <h3 className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">{ activeMockCount }</h3>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Disajikan langsung via Gateway</p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <SparklesIcon className="h-5 w-5" />
                        </div>
                    </div>

                    <div className="rounded-xl border bg-card p-4 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">Tervalidasi</p>
                            <h3 className="text-2xl font-bold mt-1 text-blue-600 dark:text-blue-400">{ validatedCount }</h3>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Disetujui oleh admin</p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                            <UserCheckIcon className="h-5 w-5" />
                        </div>
                    </div>

                    <div className="rounded-xl border bg-card p-4 shadow-sm flex items-center justify-between">
                        <div className="overflow-hidden">
                            <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">Target Asli</p>
                            <p className="font-mono text-xs font-semibold truncate mt-1 text-foreground" title={ itemShort.master_url?.original_url }>
                                { itemShort.master_url?.original_name || 'Master URL' }
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate" title={ itemShort.master_url?.original_url }>
                                { itemShort.master_url?.original_url }
                            </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-zinc-500/10 text-muted-foreground shrink-0">
                            <ServerIcon className="h-5 w-5" />
                        </div>
                    </div>
                </div>

                {/* Schemas List Table / Cards */ }
                <div className="rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b flex items-center justify-between flex-wrap gap-2">
                        <div>
                            <h3 className="text-sm font-semibold text-foreground">Daftar Kontrak Skema &amp; Mock API</h3>
                            <p className="text-xs text-muted-foreground">
                                Gateway akan memeriksa tabel ini sebelum meneruskan request ke server backend asli.
                            </p>
                        </div>
                        <Button variant="outline" size="sm" onClick={ openCreateModal } className="h-7 text-xs">
                            <PlusIcon className="mr-1 h-3.5 w-3.5" /> Tambah Skema
                        </Button>
                    </div>

                    { schemas.length === 0 ? (
                        <div className="flex flex-col items-center justify-center p-12 text-center">
                            <FileCodeIcon className="h-12 w-12 text-muted-foreground/30 mb-3" />
                            <h4 className="font-semibold text-sm text-foreground">Belum ada Skema atau Mock Response</h4>
                            <p className="text-xs text-muted-foreground max-w-sm mt-1">
                                Anda dapat membuat skema baru secara manual atau otomatis mengekstraknya dari respons di halaman Sandbox / Log Akses.
                            </p>
                            <Button size="sm" onClick={ openCreateModal } className="mt-4 gap-1.5">
                                <PlusIcon className="h-4 w-4" />
                                Buat Schema Pertama
                            </Button>
                        </div>
                    ) : (
                        <div className="divide-y">
                            { schemas.map( ( schema ) =>
                            {
                                const isMockActive = Boolean( schema.is_mock_enabled && schema.mock_response !== null && schema.validated_at !== null );
                                const mockPayloadString = schema.mock_response ? JSON.stringify( schema.mock_response, null, 2 ) : '';

                                return (
                                    <div key={ schema.id } className="p-5 flex flex-col gap-4 hover:bg-muted/20 transition-colors">
                                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                                            {/* Left Info */ }
                                            <div className="flex items-start gap-3">
                                                <Badge variant="outline" className={ `font-mono text-xs font-bold px-2 py-0.5 ${ getMethodBadgeClass( schema.http_method ) }` }>
                                                    { schema.http_method }
                                                </Badge>

                                                <div>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="font-mono font-semibold text-sm text-foreground">
                                                            /{ itemShort.short_url }
                                                            { schema.sub_path ? `/${ schema.sub_path }` : '' }
                                                        </span>
                                                        { schema.label && (
                                                            <span className="text-xs text-muted-foreground font-medium">
                                                                &mdash; { schema.label }
                                                            </span>
                                                        ) }
                                                    </div>

                                                    <div className="flex items-center gap-2 flex-wrap text-[11px] text-muted-foreground mt-1">
                                                        { isMockActive ? (
                                                            <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] gap-1">
                                                                <SparklesIcon className="h-3 w-3" />
                                                                Mock Gateway Aktif ({ schema.mock_status_code })
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="secondary" className="text-[10px]">
                                                                Proxy Passthrough (Mock Non-Aktif)
                                                            </Badge>
                                                        ) }

                                                        { schema.validated_at ? (
                                                            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                                                <CheckCircle2Icon className="h-3 w-3" />
                                                                Tervalidasi { schema.validator ? `oleh ${ schema.validator.name }` : '' }
                                                            </span>
                                                        ) : (
                                                            <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                                                <ClockIcon className="h-3 w-3" />
                                                                Draft (Belum Divalidasi)
                                                            </span>
                                                        ) }

                                                        { schema.access_logs_count !== undefined && (
                                                            <>
                                                                <span>•</span>
                                                                <span>{ schema.access_logs_count } request tercatat</span>
                                                            </>
                                                        ) }
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Action Buttons */ }
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-8 text-xs gap-1.5"
                                                    onClick={ () => openEditModal( schema ) }
                                                >
                                                    <PencilIcon className="h-3.5 w-3.5 text-primary" />
                                                    Edit &amp; Faker
                                                </Button>

                                                { mockPayloadString && (
                                                    <CopyButton
                                                        text={ mockPayloadString }
                                                        label="Salin Mock JSON"
                                                        className="h-8 text-xs"
                                                    />
                                                ) }

                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-8 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                                                    onClick={ () => handleDelete( schema ) }
                                                    disabled={ deletingId === schema.id }
                                                >
                                                    <TrashIcon className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Collapsible / Preview of Mock Body */ }
                                        { schema.mock_response && (
                                            <div className="rounded-lg border bg-zinc-950 text-zinc-200 dark:bg-zinc-900 p-3 font-mono text-xs max-h-36 overflow-y-auto leading-relaxed">
                                                <pre>{ mockPayloadString }</pre>
                                            </div>
                                        ) }
                                    </div>
                                );
                            } ) }
                        </div>
                    ) }
                </div>
            </div>

            {/* Modal Create & Edit Schema / Mock */}
            { modalOpen && (
                <GenerateSchemaModal
                    open={ modalOpen }
                    onOpenChange={ setModalOpen }
                    onSuccess={ () => mutate() }
                />
            ) }
        </>
    );
}

ItemShortSchemas.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Master URLs', href: masterIndex().url },
        { title: 'Schema & Mock API', href: '#' },
    ],
};
