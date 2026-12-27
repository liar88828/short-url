import { Head, Link, router } from '@inertiajs/react';
import { CheckCircle2Icon, ClockIcon, ExternalLinkIcon, FileCodeIcon, FlaskConicalIcon, GlobeIcon, HistoryIcon, PencilIcon, PlusIcon, TrashIcon, UserCheckIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import DashboardController from '@/actions/App/Http/Controllers/DashboardController';
import { logs as itemLogs, schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import SchemaPayloadController, { destroy as destroySchemaPayload, index as schemasIndex } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { CopyButton } from '@/components/copy-button';
import { EvaStatTile } from '@/components/evangelion/sync/stat-tile';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { Pagination } from '@/components/pagination';
import { EvaButton } from '@/components/evangelion/button';
import { EvaInputSearch } from '@/components/evangelion/input';
import { EvaSelect, EvaSelectContent, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { useDebounceInertia } from '@/hooks/use-debounce-inertia';
import { getEvaMethodVariant } from '@/lib/formater';
import { SchemaPayloadModal } from '@/pages/schemas/schema-payload-modal';
import { sandbox } from '@/routes';
import type { ItemShort, PaginatedData, SchemaPayload } from '@/types';

type Props = {
    schemas: PaginatedData<SchemaPayload>;
    itemShorts: ItemShort[];
    filters: {
        search: string;
        method: string;
        item_short_id: string;
        status: string;
    };
    stats: {
        total: number;
        validated: number;
        total_hits: number;
    };
};

export default function SchemasIndex({ schemas, itemShorts, filters, stats }: Props) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingSchema, setEditingSchema] = useState<SchemaPayload | null>(null);
    const [selectedItemShort, setSelectedItemShort] = useState<ItemShort | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const [search, setSearch] = useState(filters.search || '');
    const [method, setMethod] = useState(filters.method || '');
    const [itemShortId, setItemShortId] = useState(filters.item_short_id || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');

    const { trigger: triggerFilter, reset: resetFilter } = useDebounceInertia({
        url: schemasIndex().url,
        params: {
            search,
            method,
            item_short_id: itemShortId,
            status: statusFilter,
        },
        delay: 400,
        immediateKeys: ['method', 'item_short_id', 'status'],
    });

    const openCreateModal = (item?: ItemShort) => {
        setEditingSchema(null);
        setSelectedItemShort(item ?? itemShorts[0] ?? null);
        setModalOpen(true);
    };

    const openEditModal = (schema: SchemaPayload) => {
        setEditingSchema(schema);
        const parentItem = itemShorts.find((i) => i.id === schema.item_short_id) ?? schema.item_short ?? null;
        setSelectedItemShort(parentItem);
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
                toast.success('Schema payload berhasil dihapus');
            },
            onError: () => {
                setDeletingId(null);
                toast.error('Gagal menghapus schema payload');
            },
        });
    };

    const handleApplyFilter = (e?: React.FormEvent) => {
        if (e) {
            e.preventDefault();
        }

        triggerFilter();
    };

    const handleResetFilter = () => {
        setSearch('');
        setMethod('');
        setItemShortId('');
        setStatusFilter('');
        resetFilter();
    };

    const validatedPercent = stats.total > 0 ? Math.round((stats.validated / stats.total) * 100) : 0;

    return (
        <>
            <Head title="Endpoint Schemas" />

            {selectedItemShort && (
                <SchemaPayloadModal
                    open={modalOpen}
                    onOpenChange={setModalOpen}
                    onClose={() => {
                        setModalOpen(false);
                        setEditingSchema(null);
                    }}
                    itemShort={selectedItemShort}
                    editingSchema={editingSchema}
                />
            )}

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="SCHEMA REGISTRY" labelJp="構造定義" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                DRAFT-07
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            Endpoint Schemas
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Katalog semua JSON Schema respons yang terdaftar di setiap gateway URL endpoint.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Link href={sandbox().url} className="eu-btn" data-variant="nominal">
                            <FlaskConicalIcon className="size-4" />
                            Buka Sandbox API
                        </Link>
                        <button type="button" className="eu-btn" data-variant="primary" disabled={itemShorts.length === 0} onClick={() => openCreateModal()}>
                            <PlusIcon className="size-4" />
                            Tambah Schema Endpoint
                        </button>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <EvaStatTile label="TOTAL SCHEMA" labelJp="総数" value={stats.total.toLocaleString()} unit="ENDPOINT" caption="Terdaftar di gateway" tone="default" />
                    <EvaStatTile label="TERVERIFIKASI" labelJp="検証済" value={stats.validated.toLocaleString()} unit={`${validatedPercent}%`} caption="Validated contracts" tone="ok" />
                    <EvaStatTile label="LOG ACCESS HITS" labelJp="通信数" value={stats.total_hits.toLocaleString()} unit="HITS" caption="Total panggilan endpoint" tone="default" />
                </div>

                {/* Filter Toolbar */}
                <form onSubmit={handleApplyFilter} className="flex flex-wrap items-center gap-3 p-3.5" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <EvaInputSearch
                        containerClassName="min-w-[220px] flex-1"
                        placeholder="Cari sub path, label, catatan, atau nama short URL..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <EvaSelect value={method || 'ALL'} onValueChange={(val) => setMethod(val === 'ALL' ? '' : val)}>
                        <EvaSelectTrigger className="h-9 w-full text-xs sm:w-[150px]">
                            <EvaSelectValue placeholder="Semua HTTP Method" />
                        </EvaSelectTrigger>
                        <EvaSelectContent>
                            <EvaSelectItem value="ALL">Semua HTTP Method</EvaSelectItem>
                            <EvaSelectItem value="GET">GET</EvaSelectItem>
                            <EvaSelectItem value="POST">POST</EvaSelectItem>
                            <EvaSelectItem value="PUT">PUT</EvaSelectItem>
                            <EvaSelectItem value="PATCH">PATCH</EvaSelectItem>
                            <EvaSelectItem value="DELETE">DELETE</EvaSelectItem>
                        </EvaSelectContent>
                    </EvaSelect>

                    <EvaSelect value={itemShortId || 'ALL'} onValueChange={(val) => setItemShortId(val === 'ALL' ? '' : val)}>
                        <EvaSelectTrigger className="h-9 w-full text-xs sm:w-[200px]">
                            <EvaSelectValue placeholder="Semua Short URL Gateway" />
                        </EvaSelectTrigger>
                        <EvaSelectContent>
                            <EvaSelectItem value="ALL">Semua Short URL Gateway</EvaSelectItem>
                            {itemShorts.map((i) => (
                                <EvaSelectItem key={i.id} value={String(i.id)}>
                                    /{i.short_url} ({i.short_name})
                                </EvaSelectItem>
                            ))}
                        </EvaSelectContent>
                    </EvaSelect>

                    <EvaSelect value={statusFilter || 'ALL'} onValueChange={(val) => setStatusFilter(val === 'ALL' ? '' : val)}>
                        <EvaSelectTrigger className="h-9 w-full text-xs sm:w-[170px]">
                            <EvaSelectValue placeholder="Semua Status" />
                        </EvaSelectTrigger>
                        <EvaSelectContent>
                            <EvaSelectItem value="ALL">Semua Status</EvaSelectItem>
                            <EvaSelectItem value="validated">Terverifikasi</EvaSelectItem>
                            <EvaSelectItem value="unvalidated">Belum Terverifikasi</EvaSelectItem>
                        </EvaSelectContent>
                    </EvaSelect>

                    {(search || method || itemShortId || statusFilter) && (
                        <button type="button" className="eu-btn" onClick={handleResetFilter}>
                            Reset
                        </button>
                    )}
                </form>

                {/* Schemas List Table */}
                <div className="overflow-hidden" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <EvaTable className="w-full text-xs">
                        <EvaTableHeader className="font-mono text-[10px] tracking-wider uppercase" style={{ background: 'var(--eu-surface-2)' }}>
                            <EvaTableRow style={{ borderColor: 'var(--eu-border-soft)' }}>
                                <EvaTableHead className="px-4 py-3 font-semibold">Gateway &amp; Endpoint</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 font-semibold">Method</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 text-center font-semibold">Cache</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 font-semibold">Status Schema</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 font-semibold">Validasi</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 font-semibold">Log Hits</EvaTableHead>
                                <EvaTableHead className="px-4 py-3 text-right font-semibold">Aksi</EvaTableHead>
                            </EvaTableRow>
                        </EvaTableHeader>
                        <EvaTableBody>
                            {schemas.data.length === 0 ? (
                                <EvaTableRow>
                                    <EvaTableCell colSpan={7} className="py-12 text-center" style={{ color: 'var(--eu-muted)' }}>
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <FileCodeIcon className="size-8 opacity-50" style={{ color: 'var(--eu-accent)' }} />
                                            <p className="text-sm font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                                Belum ada schema payload terdaftar
                                            </p>
                                            <p className="max-w-sm text-xs">Buat schema baru secara manual atau otomatis inferensikan dari respon log akses gateway.</p>
                                            {itemShorts.length > 0 && (
                                                <button type="button" className="eu-btn mt-2" data-variant="primary" onClick={() => openCreateModal()}>
                                                    <PlusIcon className="size-4" />
                                                    Tambah Schema Pertama
                                                </button>
                                            )}
                                        </div>
                                    </EvaTableCell>
                                </EvaTableRow>
                            ) : (
                                schemas.data.map((schema) => {
                                    const parentShort = schema.item_short ?? itemShorts.find((i) => i.id === schema.item_short_id);
                                    const callingUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/api/${parentShort?.short_url ?? ''}${
                                        schema.sub_path ? `/${schema.sub_path}` : ''
                                    }`;

                                    return (
                                        <EvaTableRow key={schema.id} style={{ borderColor: 'var(--eu-border-soft)' }}>
                                            {/* Gateway & Endpoint */}
                                            <EvaTableCell className="px-4 py-3">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <GlobeIcon className="size-3.5" style={{ color: 'var(--eu-muted)' }} />
                                                        <Link
                                                            href={parentShort ? itemSchemas(parentShort.id).url : '#'}
                                                            className="text-xs font-semibold transition-colors hover:underline"
                                                            style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-ink)' }}
                                                        >
                                                            /{parentShort?.short_url}
                                                            <span style={{ color: 'var(--eu-accent)' }}>{schema.sub_path ? `/${schema.sub_path}` : ' (root)'}</span>
                                                        </Link>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--eu-muted)' }}>
                                                        <span className="max-w-[200px] truncate">{parentShort?.short_name}</span>
                                                        <CopyButton text={callingUrl} label="Salin URL" />
                                                    </div>
                                                    {schema.label && (
                                                        <span className="mt-0.5 text-[11px] font-medium" style={{ color: 'var(--eu-ink)' }}>
                                                            {schema.label}
                                                        </span>
                                                    )}
                                                </div>
                                            </EvaTableCell>

                                            {/* Method */}
                                            <EvaTableCell className="px-4 py-3 whitespace-nowrap">
                                                <span className="eu-badge" data-variant={getEvaMethodVariant(schema.http_method)}>
                                                    {schema.http_method}
                                                </span>
                                            </EvaTableCell>

                                            {/* Cache Status */}
                                            <EvaTableCell className="px-4 py-3 text-center whitespace-nowrap">
                                                <span className="eu-badge" data-variant={schema.is_cache ? 'mint' : undefined}>
                                                    {schema.is_cache ? 'ON' : 'OFF'}
                                                </span>
                                            </EvaTableCell>

                                            {/* Status Schema */}
                                            <EvaTableCell className="px-4 py-3 whitespace-nowrap">
                                                <span className="eu-badge" data-variant={schema.response_schema ? 'blue' : undefined}>
                                                    {schema.response_schema ? 'JSON Schema Ready' : 'Tanpa Schema'}
                                                </span>
                                            </EvaTableCell>

                                            {/* Validasi */}
                                            <EvaTableCell className="px-4 py-3 whitespace-nowrap">
                                                {schema.validated_at ? (
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--eu-mint)' }}>
                                                            <CheckCircle2Icon className="size-3" />
                                                            Terverifikasi
                                                        </span>
                                                        <span className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--eu-muted)' }}>
                                                            <UserCheckIcon className="size-2.5" />
                                                            {schema.validator?.name ?? 'Admin'}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-[11px] italic" style={{ color: 'var(--eu-muted)' }}>
                                                        <ClockIcon className="size-3" />
                                                        Belum Diverifikasi
                                                    </span>
                                                )}
                                            </EvaTableCell>

                                            {/* Log Hits */}
                                            <EvaTableCell className="px-4 py-3 whitespace-nowrap" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                {parentShort ? (
                                                    <Link
                                                        href={itemLogs(parentShort.id).url}
                                                        className="inline-flex items-center gap-1 text-xs transition-colors hover:text-[var(--eu-accent)]"
                                                        title="Lihat Log Akses untuk Endpoint ini"
                                                    >
                                                        <HistoryIcon className="size-3" />
                                                        {schema.access_logs_count ?? 0} hits
                                                    </Link>
                                                ) : (
                                                    <span>{schema.access_logs_count ?? 0} hits</span>
                                                )}
                                            </EvaTableCell>

                                            {/* Action buttons */}
                                            <EvaTableCell className="px-4 py-3 text-right whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {parentShort && (
                                                        <EvaButton
                                                            variant="monolith"
                                                            size="sm"
                                                            className="h-7 px-2 text-xs"
                                                            render={
                                                                <Link
                                                                    href={`${sandbox().url}?short_id=${parentShort.id}&sub_path=${encodeURIComponent(schema.sub_path)}&method=${schema.http_method}`}
                                                                />
                                                            }
                                                            title="Test di Sandbox API"
                                                        >
                                                            <FlaskConicalIcon className="size-3.5" style={{ color: 'var(--eu-accent)' }} />
                                                        </EvaButton>
                                                    )}

                                                    <EvaButton variant="monolith" size="sm" className="h-7 px-2 text-xs" onClick={() => openEditModal(schema)} title="Edit Schema">
                                                        <PencilIcon className="size-3.5" />
                                                    </EvaButton>

                                                    {parentShort && (
                                                        <EvaButton
                                                            variant="monolith"
                                                            size="sm"
                                                            className="h-7 px-2 text-xs"
                                                            render={<Link href={itemSchemas(parentShort.id).url} />}
                                                            title="Buka Halaman Schema Gateway"
                                                        >
                                                            <ExternalLinkIcon className="size-3.5" style={{ color: 'var(--eu-muted)' }} />
                                                        </EvaButton>
                                                    )}

                                                    <EvaButton variant="monolith" size="sm" render={<Link href={itemLogs(schema.item_short_id).url} />} title="Riwayat log & payload">
                                                        <HistoryIcon className="size-4" style={{ color: 'var(--eu-accent)' }} />
                                                    </EvaButton>

                                                    <EvaButton
                                                        variant="emergency"
                                                        size="sm"
                                                        className="h-7 px-2 text-xs"
                                                        disabled={deletingId === schema.id}
                                                        onClick={() => handleDelete(schema)}
                                                        title="Hapus Schema"
                                                    >
                                                        <TrashIcon className="size-3.5" />
                                                    </EvaButton>
                                                </div>
                                            </EvaTableCell>
                                        </EvaTableRow>
                                    );
                                })
                            )}
                        </EvaTableBody>
                    </EvaTable>

                    <div className="p-4" style={{ borderTop: '1px solid var(--eu-border-soft)' }}>
                        <Pagination data={schemas} itemName="schema" />
                    </div>
                </div>
            </div>
        </>
    );
}

SchemasIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: DashboardController.index().url },
        { title: 'Endpoint Schemas', href: SchemaPayloadController.index().url },
    ],
};
