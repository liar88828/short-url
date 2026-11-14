import { useState } from 'react';
import { useSandboxStore } from '@/stores/use-sandbox-store';
import { Head, Link, router } from '@inertiajs/react';
import useSWR from 'swr';
import { dashboard, sandbox } from '@/routes';
import { index as masterIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { destroy as destroySchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import GenerateSchemaModal from '@/pages/sandbox/sandbox-generate-schema-modal';
import { toast } from 'sonner';
import { ArrowLeftIcon, FileCodeIcon, PlusIcon, PencilIcon, TrashIcon, HistoryIcon, FlaskConicalIcon, ServerIcon, ClockIcon, UserCheckIcon, CheckCircle2Icon } from 'lucide-react';
import { fetcher } from '@/lib/fetcher';
import type { ItemShort, SchemaPayload } from '@/types';

type Props = {
    itemShort: ItemShort;
    schemas: SchemaPayload[];
};

export default function ItemShortSchemas({ itemShort: initialItemShort, schemas: initialSchemas }: Props) {
    const { data, mutate } = useSWR<{
        itemShort: ItemShort;
        schemas: SchemaPayload[];
    }>(`/item-shorts/${initialItemShort.id}/schemas`, fetcher, {
        fallbackData: { itemShort: initialItemShort, schemas: initialSchemas },
        revalidateOnFocus: true,
    });

    const itemShort = data?.itemShort ?? initialItemShort;
    const schemas = data?.schemas ?? initialSchemas;

    const sandboxStore = useSandboxStore();
    const [modalOpen, setModalOpen] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const openCreateModal = () => {
        sandboxStore.setSelectedItemOverride(itemShort);
        sandboxStore.setEditingSchema(null);
        setModalOpen(true);
    };

    const openEditModal = (schema: SchemaPayload) => {
        sandboxStore.setSelectedItemOverride(itemShort);
        sandboxStore.setSubPath(schema.sub_path ?? '');
        sandboxStore.setMethod(schema.http_method);
        sandboxStore.setEditingSchema(schema);
        setModalOpen(true);
    };

    const handleDelete = (schema: SchemaPayload) => {
        if (!confirm(`Hapus skema payload untuk sub-path "/${schema.sub_path || '(root)'}" (${schema.http_method})?`)) {
            return;
        }

        setDeletingId(schema.id);
        router.delete(destroySchemaPayload(schema.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                setDeletingId(null);
                void mutate();
                toast.success('Schema payload berhasil dihapus.');
            },
            onError: () => {
                setDeletingId(null);
                toast.error('Gagal menghapus schema payload.');
            },
        });
    };

    const getMethodBadgeClass = (m: string) => {
        switch (m.toUpperCase()) {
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

    const validatedCount = schemas.filter((s) => s.validated_at !== null).length;

    return (
        <>
            <Head title={`Schema API: ${itemShort.short_name}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Top Navigation & Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" asChild>
                            <Link href={masterIndex().url}>
                                <ArrowLeftIcon className="mr-1 h-4 w-4" />
                                Master URLs
                            </Link>
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-bold tracking-tight">Schema Payload API</h1>
                                <Badge variant="outline" className="font-mono text-xs">
                                    /{itemShort.short_url}
                                </Badge>
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Kelola kontrak respons API dan validasi skema untuk <strong className="text-foreground">{itemShort.short_name}</strong>
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" size="sm" asChild>
                            <Link href={itemLogs(itemShort.id).url}>
                                <HistoryIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                                Riwayat Log
                            </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                            <Link href={sandbox().url}>
                                <FlaskConicalIcon className="mr-1.5 h-3.5 w-3.5 text-amber-500" />
                                Sandbox Tester
                            </Link>
                        </Button>
                        <Button size="sm" onClick={openCreateModal} className="gap-1.5 bg-primary text-primary-foreground shadow-xs">
                            <PlusIcon className="h-4 w-4" />
                            Buat Schema Baru
                        </Button>
                    </div>
                </div>

                {/* Overview Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-sm">
                        <div>
                            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Total Schema</p>
                            <h3 className="mt-1 text-2xl font-bold">{schemas.length}</h3>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">Endpoint terdaftar</p>
                        </div>
                        <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                            <FileCodeIcon className="h-5 w-5" />
                        </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-sm">
                        <div>
                            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Tervalidasi</p>
                            <h3 className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400">{validatedCount}</h3>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">Disetujui oleh admin</p>
                        </div>
                        <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-600 dark:text-blue-400">
                            <UserCheckIcon className="h-5 w-5" />
                        </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-sm">
                        <div className="overflow-hidden">
                            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Target Asli</p>
                            <p className="mt-1 truncate font-mono text-xs font-semibold text-foreground" title={itemShort.master_url?.original_url}>
                                {itemShort.master_url?.original_name || 'Master URL'}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground" title={itemShort.master_url?.original_url}>
                                {itemShort.master_url?.original_url}
                            </p>
                        </div>
                        <div className="shrink-0 rounded-xl bg-zinc-500/10 p-2.5 text-muted-foreground">
                            <ServerIcon className="h-5 w-5" />
                        </div>
                    </div>
                </div>

                {/* Schemas List Table / Cards */}
                <div className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
                        <div>
                            <h3 className="text-sm font-semibold text-foreground">Daftar Kontrak Skema API</h3>
                            <p className="text-xs text-muted-foreground">Daftar JSON Schema yang terdaftar untuk endpoint pada item short ini.</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={openCreateModal} className="h-7 text-xs">
                            <PlusIcon className="mr-1 h-3.5 w-3.5" /> Tambah Skema
                        </Button>
                    </div>

                    {schemas.length === 0 ? (
                        <div className="flex flex-col items-center justify-center p-12 text-center">
                            <FileCodeIcon className="mb-3 h-12 w-12 text-muted-foreground/30" />
                            <h4 className="text-sm font-semibold text-foreground">Belum ada Skema</h4>
                            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                                Anda dapat membuat skema baru secara manual atau otomatis mengekstraknya dari respons di halaman Sandbox / Log Akses.
                            </p>
                            <Button size="sm" onClick={openCreateModal} className="mt-4 gap-1.5">
                                <PlusIcon className="h-4 w-4" />
                                Buat Schema Pertama
                            </Button>
                        </div>
                    ) : (
                        <div className="divide-y">
                            {schemas.map((schema) => {
                                const schemaPayloadString = schema.response_schema ? JSON.stringify(schema.response_schema, null, 2) : '';

                                return (
                                    <div key={schema.id} className="flex flex-col gap-4 p-5 transition-colors hover:bg-muted/20">
                                        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                                            {/* Left Info */}
                                            <div className="flex items-start gap-3">
                                                <Badge variant="outline" className={`px-2 py-0.5 font-mono text-xs font-bold ${getMethodBadgeClass(schema.http_method)}`}>
                                                    {schema.http_method}
                                                </Badge>

                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-mono text-sm font-semibold text-foreground">
                                                            /{itemShort.short_url}
                                                            {schema.sub_path ? `/${schema.sub_path}` : ''}
                                                        </span>
                                                        {schema.label && <span className="text-xs font-medium text-muted-foreground">&mdash; {schema.label}</span>}
                                                    </div>

                                                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                                                        {schema.validated_at ? (
                                                            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                                                <CheckCircle2Icon className="h-3 w-3" />
                                                                Tervalidasi {schema.validator ? `oleh ${schema.validator.name}` : ''}
                                                            </span>
                                                        ) : (
                                                            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                                                <ClockIcon className="h-3 w-3" />
                                                                Draft (Belum Divalidasi)
                                                            </span>
                                                        )}

                                                        {schema.access_logs_count !== undefined && (
                                                            <>
                                                                <span>•</span>
                                                                <span>{schema.access_logs_count} request tercatat</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => openEditModal(schema)}>
                                                    <PencilIcon className="h-3.5 w-3.5 text-primary" />
                                                    Edit Skema
                                                </Button>

                                                {schemaPayloadString && <CopyButton text={schemaPayloadString} label="Salin Schema JSON" className="h-8 text-xs" />}

                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-8 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() => handleDelete(schema)}
                                                    disabled={deletingId === schema.id}
                                                >
                                                    <TrashIcon className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Preview of Response Schema */}
                                        {schema.response_schema && (
                                            <div className="max-h-screen overflow-y-auto rounded-lg border bg-zinc-950 p-3 font-mono text-xs leading-relaxed text-zinc-200 dark:bg-zinc-900">
                                                <pre>{schemaPayloadString}</pre>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Create & Edit Schema */}
            {modalOpen && <GenerateSchemaModal onOpenChange={setModalOpen} onSuccess={() => mutate()} />}
        </>
    );
}

ItemShortSchemas.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Master URLs', href: masterIndex().url },
        { title: 'Schema API', href: '#' },
    ],
};
