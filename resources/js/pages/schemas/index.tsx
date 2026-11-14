import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { index as schemasIndex, destroy as destroySchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { schemas as itemSchemas, logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { sandbox } from '@/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { CopyButton } from '@/components/copy-button';
import { Pagination } from '@/components/pagination';
import { SchemaPayloadModal } from '@/pages/schemas/schema-payload-modal';
import { useDebounceInertia } from '@/hooks/use-debounce-inertia';
import { toast } from 'sonner';
import { FileCodeIcon, PlusIcon, PencilIcon, TrashIcon, FlaskConicalIcon, GlobeIcon, SearchIcon, CheckCircle2Icon, HistoryIcon, UserCheckIcon, ClockIcon, ExternalLinkIcon } from 'lucide-react';
import type { ItemShort, SchemaPayload, PaginatedData } from '@/types';
import { getMethodColor } from '../sandbox/sandbox-generate-schema-modal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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
        if (e) e.preventDefault();

        triggerFilter();
    };

    const handleResetFilter = () => {
        setSearch('');
        setMethod('');
        setItemShortId('');
        setStatusFilter('');
        resetFilter();
    };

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

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold tracking-tight">Endpoint Schemas</h1>
                            <Badge variant="outline" className="text-xs">
                                Draft-07
                            </Badge>
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">Katalog semua JSON Schema respons yang terdaftar di setiap gateway URL endpoint.</p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" asChild size="sm">
                            <Link href={sandbox().url}>
                                <FlaskConicalIcon className="mr-1.5 h-4 w-4 text-primary" />
                                Buka Sandbox API
                            </Link>
                        </Button>
                        <Button size="sm" disabled={itemShorts.length === 0} onClick={() => openCreateModal()} className="bg-primary hover:bg-primary/90">
                            <PlusIcon className="mr-1.5 h-4 w-4" />
                            Tambah Schema Endpoint
                        </Button>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="flex flex-col justify-between gap-2 rounded-xl border bg-card p-4 shadow-sm">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <FileCodeIcon className="h-3.5 w-3.5 text-primary" />
                            Total Schema Terdaftar
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight">{stats.total.toLocaleString()}</span>
                            <span className="text-xs text-muted-foreground">endpoint</span>
                        </div>
                    </div>

                    <div className="flex flex-col justify-between gap-2 rounded-xl border bg-card p-4 shadow-sm">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <CheckCircle2Icon className="h-3.5 w-3.5 text-blue-500" />
                            Terverifikasi (Validated)
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight text-blue-600 dark:text-blue-400">{stats.validated.toLocaleString()}</span>
                            <span className="text-xs text-muted-foreground">{stats.total > 0 ? `(${Math.round((stats.validated / stats.total) * 100)}%)` : ''}</span>
                        </div>
                    </div>

                    <div className="flex flex-col justify-between gap-2 rounded-xl border bg-card p-4 shadow-sm">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <HistoryIcon className="h-3.5 w-3.5 text-amber-500" />
                            Total Log Access Hits
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold tracking-tight">{stats.total_hits.toLocaleString()}</span>
                            <span className="text-xs text-muted-foreground">panggilan</span>
                        </div>
                    </div>
                </div>

                {/* Filter Toolbar */}
                <form onSubmit={handleApplyFilter} className="flex flex-wrap items-center gap-3">
                    <div className="relative min-w-[220px] flex-1">
                        <SearchIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input placeholder="Cari sub path, label, catatan, atau nama short URL..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 pl-9 text-xs" />
                    </div>

                    <Select value={method || 'ALL'} onValueChange={(val) => setMethod(val === 'ALL' ? '' : val)}>
                        <SelectTrigger className="h-9 w-full text-xs sm:w-[150px]">
                            <SelectValue placeholder="Semua HTTP Method" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Semua HTTP Method</SelectItem>
                            <SelectItem value="GET">GET</SelectItem>
                            <SelectItem value="POST">POST</SelectItem>
                            <SelectItem value="PUT">PUT</SelectItem>
                            <SelectItem value="PATCH">PATCH</SelectItem>
                            <SelectItem value="DELETE">DELETE</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={itemShortId || 'ALL'} onValueChange={(val) => setItemShortId(val === 'ALL' ? '' : val)}>
                        <SelectTrigger className="h-9 w-full text-xs sm:w-[200px]">
                            <SelectValue placeholder="Semua Short URL Gateway" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Semua Short URL Gateway</SelectItem>
                            {itemShorts.map((i) => (
                                <SelectItem key={i.id} value={i.id + ''}>
                                    /{i.short_url} ({i.short_name})
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={statusFilter || 'ALL'} onValueChange={(val) => setStatusFilter(val === 'ALL' ? '' : val)}>
                        <SelectTrigger className="h-9 w-full text-xs sm:w-[170px]">
                            <SelectValue placeholder="Semua Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Semua Status</SelectItem>
                            <SelectItem value="validated">Terverifikasi</SelectItem>
                            <SelectItem value="unvalidated">Belum Terverifikasi</SelectItem>
                        </SelectContent>
                    </Select>

                    {(search || method || itemShortId || statusFilter) && (
                        <Button type="button" variant="ghost" size="sm" onClick={handleResetFilter} className="h-9 text-xs">
                            Reset
                        </Button>
                    )}
                </form>

                {/* Schemas List Table */}
                <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <Table className="w-full text-xs">
                        <TableHeader className="border-b bg-muted/50 text-[10px] tracking-wider text-muted-foreground uppercase">
                            <TableRow>
                                <TableHead className="px-4 py-3 font-semibold">Gateway &amp; Endpoint</TableHead>
                                <TableHead className="px-4 py-3 font-semibold">Method</TableHead>
                                <TableHead className="px-4 py-3 text-center font-semibold">Cache</TableHead>
                                <TableHead className="px-4 py-3 font-semibold">Status Schema</TableHead>
                                <TableHead className="px-4 py-3 font-semibold">Validasi</TableHead>
                                <TableHead className="px-4 py-3 font-semibold">Log Hits</TableHead>
                                <TableHead className="px-4 py-3 text-right font-semibold">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className="divide-y divide-border">
                            {schemas.data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <FileCodeIcon className="h-8 w-8 text-muted-foreground/50" />
                                            <p className="text-sm font-medium">Belum ada schema payload terdaftar</p>
                                            <p className="max-w-sm text-xs text-muted-foreground">Buat schema baru secara manual atau otomatis inferensikan dari respon log akses gateway.</p>
                                            {itemShorts.length > 0 && (
                                                <Button size="sm" className="mt-2" onClick={() => openCreateModal()}>
                                                    <PlusIcon className="mr-1.5 h-4 w-4" />
                                                    Tambah Schema Pertama
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                schemas.data.map((schema) => {
                                    const parentShort = schema.item_short ?? itemShorts.find((i) => i.id === schema.item_short_id);
                                    const callingUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/api/${parentShort?.short_url ?? ''}${
                                        schema.sub_path ? `/${schema.sub_path}` : ''
                                    }`;

                                    return (
                                        <TableRow key={schema.id} className="transition-colors hover:bg-muted/30">
                                            {/* Gateway & Endpoint */}
                                            <TableCell className="px-4 py-3">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <GlobeIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                                        <Link
                                                            href={parentShort ? itemSchemas(parentShort.id).url : '#'}
                                                            className="font-mono text-xs font-semibold text-foreground transition-colors hover:text-primary"
                                                        >
                                                            /{parentShort?.short_url}
                                                            <span className="font-bold text-primary">{schema.sub_path ? `/${schema.sub_path}` : ' (root)'}</span>
                                                        </Link>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                                        <span className="max-w-[200px] truncate">{parentShort?.short_name}</span>
                                                        <CopyButton text={callingUrl} label="Salin URL" />
                                                    </div>
                                                    {schema.label && <span className="mt-0.5 text-[11px] font-medium text-foreground">{schema.label}</span>}
                                                </div>
                                            </TableCell>

                                            {/* Method */}
                                            <TableCell className="px-4 py-3 whitespace-nowrap">
                                                <Badge className={getMethodColor(schema.http_method)}>{schema.http_method}</Badge>
                                            </TableCell>

                                            {/* Cache Status */}
                                            <TableCell className="px-4 py-3 text-center whitespace-nowrap">
                                                <Badge variant={schema.is_cache ? 'default' : 'outline'} className="font-mono text-[10px]">
                                                    {schema.is_cache ? 'ON' : 'OFF'}
                                                </Badge>
                                            </TableCell>

                                            {/* Status Schema */}
                                            <TableCell className="px-4 py-3 whitespace-nowrap">
                                                <Badge variant="outline" className="font-mono text-[10px]">
                                                    {schema.response_schema ? 'JSON Schema Ready' : 'Tanpa Schema'}
                                                </Badge>
                                            </TableCell>

                                            {/* Validasi */}
                                            <TableCell className="px-4 py-3 whitespace-nowrap">
                                                {schema.validated_at ? (
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                                                            <CheckCircle2Icon className="h-3 w-3" />
                                                            Terverifikasi
                                                        </span>
                                                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                                                            <UserCheckIcon className="h-2.5 w-2.5" />
                                                            {schema.validator?.name ?? 'Admin'}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground italic">
                                                        <ClockIcon className="h-3 w-3" />
                                                        Belum Diverifikasi
                                                    </span>
                                                )}
                                            </TableCell>

                                            {/* Log Hits */}
                                            <TableCell className="px-4 py-3 font-mono whitespace-nowrap text-muted-foreground">
                                                {parentShort ? (
                                                    <Link
                                                        href={itemLogs(parentShort.id).url}
                                                        className="inline-flex items-center gap-1 text-xs transition-colors hover:text-primary"
                                                        title="Lihat Log Akses untuk Endpoint ini"
                                                    >
                                                        <HistoryIcon className="h-3 w-3" />
                                                        {schema.access_logs_count ?? 0} hits
                                                    </Link>
                                                ) : (
                                                    <span>{schema.access_logs_count ?? 0} hits</span>
                                                )}
                                            </TableCell>

                                            {/* Action buttons */}
                                            <TableCell className="px-4 py-3 text-right whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {parentShort && (
                                                        <Button variant="outline" size="sm" className="h-7 px-2 text-xs" asChild title="Test di Sandbox API">
                                                            <Link href={`${sandbox().url}?short_id=${parentShort.id}&sub_path=${encodeURIComponent(schema.sub_path)}&method=${schema.http_method}`}>
                                                                <FlaskConicalIcon className="h-3.5 w-3.5 text-primary" />
                                                            </Link>
                                                        </Button>
                                                    )}

                                                    <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => openEditModal(schema)} title="Edit Schema">
                                                        <PencilIcon className="h-3.5 w-3.5" />
                                                    </Button>

                                                    {parentShort && (
                                                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" asChild title="Buka Halaman Schema Gateway">
                                                            <Link href={itemSchemas(parentShort.id).url}>
                                                                <ExternalLinkIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                                            </Link>
                                                        </Button>
                                                    )}

                                                    <Button variant="ghost" size="sm" asChild title="Riwayat log & payload">
                                                        <Link href={itemLogs(schema.item_short_id).url}>
                                                            <HistoryIcon className="h-4 w-4 text-primary" />
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                        disabled={deletingId === schema.id}
                                                        onClick={() => handleDelete(schema)}
                                                        title="Hapus Schema"
                                                    >
                                                        <TrashIcon className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination */}
                    <Pagination data={schemas} itemName="schema" />
                </div>
            </div>
        </>
    );
}
