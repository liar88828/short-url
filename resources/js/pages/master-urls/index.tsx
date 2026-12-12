import { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    ClockIcon,
    DownloadIcon,
    EyeIcon,
    FileCodeIcon,
    GlobeIcon,
    HistoryIcon,
    LayersIcon,
    LayoutGridIcon,
    PencilIcon,
    PlusIcon,
    RotateCcwIcon,
    SearchIcon,
    ServerIcon,
    ShieldCheckIcon,
    TableIcon,
    TrashIcon,
} from 'lucide-react';
import { create as itemCreate, edit as itemEdit, logs as itemLogs, schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { create as masterCreate, edit as masterEdit, index as masterIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { CopyButton } from '@/components/copy-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { isItemExpired, useItemShort } from '@/hooks/use-item-short';
import { useMasterUrl } from '@/hooks/use-master-url';
import { AllowedEndpointsModal } from '@/pages/master-urls/allowed-endpoints-modal';
import { dashboard } from '@/routes';
import type { ItemShort, MasterUrl, PaginatedData } from '@/types';
import { ExportEnvModal } from './export-env-modal';
import type { EnvExportMode, SelectedEnvEntry } from './export-env-modal';
import { ItemDetailModal } from './item-detail-modal';

type Props = {
    masterUrls: PaginatedData<MasterUrl>;
};

type ViewMode = 'table' | 'card';
type StatusFilter = 'all' | 'active' | 'expired';

export default function MasterUrlIndex({ masterUrls }: Props) {
    const [selectedItem, setSelectedItem] = useState<{
        item: ItemShort;
        master: MasterUrl;
    } | null>(null);
    const [managingEndpointsItem, setManagingEndpointsItem] = useState<ItemShort | null>(null);
    const [selectedItemIds, setSelectedItemIds] = useState<number[]>([]);
    const [exportModalOpen, setExportModalOpen] = useState(false);
    const [exportMode, setExportMode] = useState<EnvExportMode>('short');
    const [viewMode, setViewMode] = useState<ViewMode>('table');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [methodFilter, setMethodFilter] = useState<string>('all');
    const [masterFilter, setMasterFilter] = useState<string>('all');
    const { deleteItem: handleDeleteItem } = useItemShort();
    const { deleteMaster: handleDeleteMaster } = useMasterUrl();

    const toggleSelectItem = (id: number) => {
        setSelectedItemIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };

    const toggleSelectAllForMaster = (items: ItemShort[], checked: boolean) => {
        const itemIds = items.map((item) => item.id);

        if (checked) {
            setSelectedItemIds((prev) => Array.from(new Set([...prev, ...itemIds])));
        } else {
            setSelectedItemIds((prev) => prev.filter((id) => !itemIds.includes(id)));
        }
    };

    const hasActiveFilters = search.trim() !== '' || statusFilter !== 'all' || methodFilter !== 'all' || masterFilter !== 'all';

    const selectedEnvEntries = useMemo<SelectedEnvEntry[]>(() => {
        const entries: SelectedEnvEntry[] = [];

        for (const master of masterUrls.data) {
            for (const item of master.item_shorts ?? []) {
                if (selectedItemIds.includes(item.id)) {
                    entries.push({ item, master });
                }
            }
        }

        return entries;
    }, [masterUrls.data, selectedItemIds]);

    const openExportModal = (mode: EnvExportMode) => {
        setExportMode(mode);
        setExportModalOpen(true);
    };

    const resetFilters = () => {
        setSearch('');
        setStatusFilter('all');
        setMethodFilter('all');
        setMasterFilter('all');
    };

    const filteredMasters = useMemo(() => {
        const query = search.trim().toLowerCase();

        return masterUrls.data
            .filter((master) => masterFilter === 'all' || String(master.id) === masterFilter)
            .map((master) => {
                const rawItems = master.item_shorts ?? [];
                const masterMatchesQuery = query === '' || master.original_name.toLowerCase().includes(query) || master.original_url.toLowerCase().includes(query);

                const filteredItems = rawItems.filter((item) => {
                    const expired = isItemExpired(item.expired_at);

                    if (statusFilter === 'active' && expired) {
                        return false;
                    }

                    if (statusFilter === 'expired' && !expired) {
                        return false;
                    }

                    if (methodFilter !== 'all') {
                        const methods = item.allow_method ?? [];

                        if (methods.length > 0 && !methods.includes(methodFilter)) {
                            return false;
                        }
                    }

                    if (query !== '' && !masterMatchesQuery) {
                        return item.short_name.toLowerCase().includes(query) || item.short_url.toLowerCase().includes(query);
                    }

                    return true;
                });

                return {
                    master,
                    items: filteredItems,
                    masterMatchesQuery,
                };
            })
            .filter(({ items, masterMatchesQuery }) => {
                if (!hasActiveFilters) {
                    return true;
                }

                if (items.length > 0) {
                    return true;
                }

                return statusFilter === 'all' && methodFilter === 'all' && query !== '' && masterMatchesQuery;
            });
    }, [masterUrls.data, search, statusFilter, methodFilter, masterFilter, hasActiveFilters]);

    return (
        <>
            <Head title="Master & Short URLs" />
            {selectedItem?.item && selectedItem?.master && (
                <ItemDetailModal item={selectedItem?.item} master={selectedItem?.master} open={selectedItem !== null} onClose={() => setSelectedItem(null)} />
            )}
            {managingEndpointsItem && <AllowedEndpointsModal item={managingEndpointsItem} open={managingEndpointsItem !== null} onClose={() => setManagingEndpointsItem(null)} />}
            <ExportEnvModal open={exportModalOpen} mode={exportMode} onModeChange={setExportMode} onClose={() => setExportModalOpen(false)} entries={selectedEnvEntries} />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Master &amp; Short URLs</h1>
                        <p className="mt-1 text-sm text-muted-foreground">Arsitektur 1 Master URL (Target Backend) &rarr; Banyak Item Short URL (Client Gateways)</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" asChild>
                            <Link href={itemCreate().url}>
                                <PlusIcon className="mr-1.5 h-4 w-4" />
                                Tambah Short Item
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href={masterCreate().url}>
                                <PlusIcon className="mr-1.5 h-4 w-4" />
                                Tambah Master URL
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Filter & View Mode Toolbar */}
                {masterUrls.data.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3.5 shadow-xs">
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                            <div className="relative w-full sm:max-w-xs">
                                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari master, URL, short name, kode..."
                                    aria-label="Cari master atau short URL"
                                    className="pl-9"
                                />
                            </div>

                            <Select value={masterFilter} onValueChange={setMasterFilter}>
                                <SelectTrigger className="w-full sm:w-48" aria-label="Filter Master URL">
                                    <SelectValue placeholder="Semua Master URL" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        <SelectItem value="all">Semua Master URL</SelectItem>
                                        {masterUrls.data.map((m) => (
                                            <SelectItem key={m.id} value={String(m.id)}>
                                                {m.original_name}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>

                            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
                                <SelectTrigger className="w-full sm:w-36" aria-label="Filter status">
                                    <SelectValue placeholder="Semua Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        <SelectItem value="all">Semua Status</SelectItem>
                                        <SelectItem value="active">Active</SelectItem>
                                        <SelectItem value="expired">Expired</SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>

                            <Select value={methodFilter} onValueChange={setMethodFilter}>
                                <SelectTrigger className="w-full sm:w-36" aria-label="Filter method">
                                    <SelectValue placeholder="Semua Method" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        <SelectItem value="all">Semua Method</SelectItem>
                                        <SelectItem value="GET">GET</SelectItem>
                                        <SelectItem value="POST">POST</SelectItem>
                                        <SelectItem value="PUT">PUT</SelectItem>
                                        <SelectItem value="PATCH">PATCH</SelectItem>
                                        <SelectItem value="DELETE">DELETE</SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>

                            {hasActiveFilters && (
                                <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                                    <RotateCcwIcon className="mr-1.5 h-3.5 w-3.5" />
                                    Reset
                                </Button>
                            )}
                        </div>

                        <ToggleGroup
                            type="single"
                            variant="outline"
                            size="sm"
                            value={viewMode}
                            onValueChange={(value) => {
                                if (value === 'table' || value === 'card') {
                                    setViewMode(value);
                                }
                            }}
                            aria-label="Mode tampilan"
                        >
                            <ToggleGroupItem value="table" aria-label="Table mode">
                                <TableIcon className="mr-1.5 h-4 w-4" />
                                Table
                            </ToggleGroupItem>
                            <ToggleGroupItem value="card" aria-label="Card mode">
                                <LayoutGridIcon className="mr-1.5 h-4 w-4" />
                                Card
                            </ToggleGroupItem>
                        </ToggleGroup>
                    </div>
                )}

                {/* Global Selection Export Bar */}
                {selectedEnvEntries.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
                        <span className="font-medium">{selectedEnvEntries.length} short URL dipilih</span>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button type="button" size="sm" variant="outline" onClick={() => openExportModal('real')}>
                                <DownloadIcon className="mr-1.5 h-3.5 w-3.5" />
                                Export Real .env
                            </Button>
                            <Button type="button" size="sm" onClick={() => openExportModal('short')}>
                                <DownloadIcon className="mr-1.5 h-3.5 w-3.5" />
                                Export Short / Fake .env
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setSelectedItemIds([])}>
                                Batal pilih semua
                            </Button>
                        </div>
                    </div>
                )}

                {/* Master URLs List */}
                {masterUrls.data.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-12 text-center">
                        <LayersIcon className="mx-auto mb-4 h-12 w-12 text-muted-foreground opacity-40" />
                        <h3 className="text-lg font-semibold">Belum ada Master URL</h3>
                        <p className="mt-1 text-sm text-muted-foreground">Buat Master URL terlebih dahulu sebagai target sistem tujuan (original URL &amp; token).</p>
                        <div className="mt-5">
                            <Button asChild>
                                <Link href={masterCreate().url}>
                                    <PlusIcon className="mr-2 h-4 w-4" />
                                    Buat Master URL Pertama
                                </Link>
                            </Button>
                        </div>
                    </div>
                ) : filteredMasters.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-12 text-center">
                        <SearchIcon className="mx-auto mb-3 h-10 w-10 text-muted-foreground opacity-40" />
                        <h3 className="text-base font-semibold">Tidak ada hasil yang cocok</h3>
                        <p className="mt-1 text-sm text-muted-foreground">Coba ubah kata kunci pencarian atau reset filter yang aktif.</p>
                        <div className="mt-4">
                            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                                <RotateCcwIcon className="mr-1.5 h-3.5 w-3.5" />
                                Reset Filter
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col gap-6">
                        {filteredMasters.map(({ master, items }) => {
                            const origin = typeof window !== 'undefined' ? window.location.origin : '';

                            return (
                                <div key={master.id} className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
                                    {/* Master URL Header Bar */}
                                    <div className="flex flex-col justify-between gap-4 border-b bg-muted/40 p-4 sm:p-5 lg:flex-row lg:items-center">
                                        <div className="flex items-start gap-3 sm:items-center">
                                            <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
                                                <ServerIcon className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h2 className="text-lg font-semibold">{master.original_name}</h2>
                                                    <Badge variant="secondary" className="text-xs">
                                                        {items.length} Short URL
                                                        {items.length !== 1 ? 's' : ''}
                                                    </Badge>
                                                </div>
                                                <div className="mt-1 flex max-w-xl items-center gap-2 truncate font-mono text-xs text-muted-foreground">
                                                    <GlobeIcon className="h-3.5 w-3.5 flex-shrink-0" />
                                                    <span className="truncate" title={master.original_url}>
                                                        {master.original_url}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Master Actions */}
                                        <div className="flex items-center gap-2 self-end lg:self-center">
                                            <Button size="sm" variant="outline" asChild>
                                                <Link href={`${itemCreate().url}?master_url_id=${master.id}`}>
                                                    <PlusIcon className="mr-1.5 h-3.5 w-3.5" />
                                                    Tambah Item
                                                </Link>
                                            </Button>
                                            <Button size="sm" variant="ghost" asChild>
                                                <Link href={masterEdit(master.id).url}>
                                                    <PencilIcon className="h-3.5 w-3.5" />
                                                </Link>
                                            </Button>
                                            <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => handleDeleteMaster(master.id)}>
                                                <TrashIcon className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>

                                    {/* Selection Summary Bar */}
                                    {selectedItemIds.some((id) => items.some((item) => item.id === id)) && (
                                        <div className="flex items-center justify-between border-b bg-muted/40 px-5 py-2 text-xs">
                                            <span className="font-medium">{items.filter((item) => selectedItemIds.includes(item.id)).length} item dipilih</span>
                                            <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toggleSelectAllForMaster(items, false)}>
                                                Batal pilih
                                            </Button>
                                        </div>
                                    )}

                                    {/* Items View: Table Mode or Card Mode */}
                                    {viewMode === 'table' ? (
                                        <div className="p-0">
                                            <Table>
                                                <TableHeader className="bg-muted/20">
                                                    <TableRow>
                                                        <TableHead className="w-10 pl-5">
                                                            <Checkbox
                                                                checked={items.length > 0 && items.every((item) => selectedItemIds.includes(item.id))}
                                                                onCheckedChange={(checked) => toggleSelectAllForMaster(items, Boolean(checked))}
                                                                aria-label={`Pilih semua item untuk ${master.original_name}`}
                                                            />
                                                        </TableHead>
                                                        <TableHead className="text-xs uppercase">Nama Item</TableHead>
                                                        <TableHead className="text-xs uppercase">Short Code &amp; Gateway URL</TableHead>
                                                        <TableHead className="text-xs uppercase">Status</TableHead>
                                                        <TableHead className="text-xs uppercase">Kadaluarsa</TableHead>
                                                        <TableHead className="pr-5 text-right text-xs uppercase">Aksi</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {items.length === 0 ? (
                                                        <TableRow>
                                                            <TableCell colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                                                                Belum ada short URL item untuk master ini.{' '}
                                                                <Link href={`${itemCreate().url}?master_url_id=${master.id}`} className="text-primary underline hover:opacity-80">
                                                                    Buat sekarang
                                                                </Link>
                                                            </TableCell>
                                                        </TableRow>
                                                    ) : (
                                                        items.map((item) => {
                                                            const expired = isItemExpired(item.expired_at);
                                                            const gatewayUrl = `${origin}/${item.short_url}`;

                                                            return (
                                                                <TableRow key={item.id}>
                                                                    <TableCell className="pl-5">
                                                                        <Checkbox
                                                                            checked={selectedItemIds.includes(item.id)}
                                                                            onCheckedChange={() => toggleSelectItem(item.id)}
                                                                            aria-label={`Pilih ${item.short_name}`}
                                                                        />
                                                                    </TableCell>
                                                                    <TableCell className="font-medium">
                                                                        <div className="flex flex-col gap-1.5">
                                                                            <span>{item.short_name}</span>
                                                                            <div className="flex flex-wrap items-center gap-1.5">
                                                                                {item.allow_method && item.allow_method.length > 0 ? (
                                                                                    item.allow_method.map((m) => (
                                                                                        <Badge key={m} variant="secondary" className="px-1.5 py-0 font-mono text-[10px]">
                                                                                            {m}
                                                                                        </Badge>
                                                                                    ))
                                                                                ) : (
                                                                                    <Badge variant="secondary" className="px-1.5 py-0 font-mono text-[10px]">
                                                                                        ALL
                                                                                    </Badge>
                                                                                )}

                                                                                {item.allow_endpoints && item.allow_endpoints.length > 0 ? (
                                                                                    <button
                                                                                        type="button"
                                                                                        className="flex cursor-pointer items-center gap-1 rounded border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-400"
                                                                                        onClick={() => setManagingEndpointsItem(item)}
                                                                                        title="Klik untuk kelola allowed endpoints"
                                                                                    >
                                                                                        <ShieldCheckIcon className="h-3 w-3" />
                                                                                        {item.allow_endpoints.length} Endpoints
                                                                                    </button>
                                                                                ) : (
                                                                                    <button
                                                                                        type="button"
                                                                                        className="flex cursor-pointer items-center gap-1 rounded border border-blue-500/20 bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-600 transition-colors hover:bg-blue-500/20 dark:text-blue-400"
                                                                                        onClick={() => setManagingEndpointsItem(item)}
                                                                                        title="Klik untuk batasi allowed endpoints"
                                                                                    >
                                                                                        <GlobeIcon className="h-3 w-3" />
                                                                                        All Endpoints
                                                                                    </button>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        <div className="flex items-center gap-2">
                                                                            <code className="rounded bg-muted px-2 py-0.5 text-xs font-semibold text-primary">/{item.short_url}</code>
                                                                            <CopyButton text={gatewayUrl} label="Salin URL" />
                                                                        </div>
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        {expired ? (
                                                                            <Badge variant="destructive" className="text-[11px]">
                                                                                Expired
                                                                            </Badge>
                                                                        ) : (
                                                                            <Badge variant="default" className="bg-emerald-600 text-[11px] hover:bg-emerald-700">
                                                                                Active
                                                                            </Badge>
                                                                        )}
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        {item.expired_at ? (
                                                                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                                                                <ClockIcon className="h-3 w-3" />
                                                                                {new Date(item.expired_at).toLocaleDateString('id-ID', {
                                                                                    day: '2-digit',
                                                                                    month: 'short',
                                                                                    year: 'numeric',
                                                                                })}
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-xs text-muted-foreground">—</span>
                                                                        )}
                                                                    </TableCell>
                                                                    <TableCell className="pr-5 text-right">
                                                                        <div className="flex items-center justify-end gap-1.5">
                                                                            <Button variant="ghost" size="sm" title="Lihat detail & cURL" onClick={() => setSelectedItem({ item, master })}>
                                                                                <EyeIcon className="h-4 w-4" />
                                                                            </Button>
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="sm"
                                                                                className="text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400"
                                                                                title="Kelola Allowed Endpoints (Whitelist Sub-Paths)"
                                                                                onClick={() => setManagingEndpointsItem(item)}
                                                                            >
                                                                                <ShieldCheckIcon className="h-4 w-4" />
                                                                            </Button>
                                                                            <Button variant="ghost" size="sm" asChild title="Kelola Schema API">
                                                                                <Link href={itemSchemas(item.id).url}>
                                                                                    <FileCodeIcon className="h-4 w-4 text-indigo-500 hover:text-indigo-600" />
                                                                                </Link>
                                                                            </Button>
                                                                            <Button variant="ghost" size="sm" asChild title="Riwayat log & payload">
                                                                                <Link href={itemLogs(item.id).url}>
                                                                                    <HistoryIcon className="h-4 w-4 text-primary" />
                                                                                </Link>
                                                                            </Button>
                                                                            <Button variant="ghost" size="sm" asChild title="Edit item">
                                                                                <Link href={itemEdit(item.id).url}>
                                                                                    <PencilIcon className="h-4 w-4" />
                                                                                </Link>
                                                                            </Button>
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="sm"
                                                                                className="text-destructive hover:text-destructive"
                                                                                title="Hapus item"
                                                                                onClick={() => handleDeleteItem(item.id)}
                                                                            >
                                                                                <TrashIcon className="h-4 w-4" />
                                                                            </Button>
                                                                        </div>
                                                                    </TableCell>
                                                                </TableRow>
                                                            );
                                                        })
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    ) : items.length === 0 ? (
                                        <div className="py-8 text-center text-xs text-muted-foreground">
                                            Belum ada short URL item untuk master ini.{' '}
                                            <Link href={`${itemCreate().url}?master_url_id=${master.id}`} className="text-primary underline hover:opacity-80">
                                                Buat sekarang
                                            </Link>
                                        </div>
                                    ) : (
                                        <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                                            {items.map((item) => {
                                                const expired = isItemExpired(item.expired_at);
                                                const gatewayUrl = `${origin}/${item.short_url}`;

                                                return (
                                                    <Card key={item.id} className="flex flex-col justify-between">
                                                        <CardHeader className="pb-2">
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div className="flex items-start gap-2.5">
                                                                    <Checkbox
                                                                        checked={selectedItemIds.includes(item.id)}
                                                                        onCheckedChange={() => toggleSelectItem(item.id)}
                                                                        aria-label={`Pilih ${item.short_name}`}
                                                                        className="mt-1"
                                                                    />
                                                                    <div className="flex flex-col gap-1">
                                                                        <span className="leading-tight font-semibold">{item.short_name}</span>
                                                                        <div className="flex items-center gap-1.5">
                                                                            <code className="rounded bg-muted px-2 py-0.5 text-xs font-semibold text-primary">/{item.short_url}</code>
                                                                            <CopyButton text={gatewayUrl} label="Salin URL" />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                {expired ? (
                                                                    <Badge variant="destructive" className="shrink-0 text-[11px]">
                                                                        Expired
                                                                    </Badge>
                                                                ) : (
                                                                    <Badge variant="default" className="shrink-0 bg-emerald-600 text-[11px] hover:bg-emerald-700">
                                                                        Active
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </CardHeader>

                                                        <CardContent className="flex flex-col gap-2.5 pb-3">
                                                            <div className="flex flex-wrap items-center gap-1.5">
                                                                {item.allow_method && item.allow_method.length > 0 ? (
                                                                    item.allow_method.map((m) => (
                                                                        <Badge key={m} variant="secondary" className="px-1.5 py-0 font-mono text-[10px]">
                                                                            {m}
                                                                        </Badge>
                                                                    ))
                                                                ) : (
                                                                    <Badge variant="secondary" className="px-1.5 py-0 font-mono text-[10px]">
                                                                        ALL
                                                                    </Badge>
                                                                )}

                                                                {item.allow_endpoints && item.allow_endpoints.length > 0 ? (
                                                                    <button
                                                                        type="button"
                                                                        className="flex cursor-pointer items-center gap-1 rounded border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-400"
                                                                        onClick={() => setManagingEndpointsItem(item)}
                                                                        title="Klik untuk kelola allowed endpoints"
                                                                    >
                                                                        <ShieldCheckIcon className="h-3 w-3" />
                                                                        {item.allow_endpoints.length} Endpoints
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        type="button"
                                                                        className="flex cursor-pointer items-center gap-1 rounded border border-blue-500/20 bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-600 transition-colors hover:bg-blue-500/20 dark:text-blue-400"
                                                                        onClick={() => setManagingEndpointsItem(item)}
                                                                        title="Klik untuk batasi allowed endpoints"
                                                                    >
                                                                        <GlobeIcon className="h-3 w-3" />
                                                                        All Endpoints
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                                <ClockIcon className="h-3.5 w-3.5" />
                                                                <span>
                                                                    {item.expired_at
                                                                        ? `Exp: ${new Date(item.expired_at).toLocaleDateString('id-ID', {
                                                                              day: '2-digit',
                                                                              month: 'short',
                                                                              year: 'numeric',
                                                                          })}`
                                                                        : 'Tanpa kadaluarsa'}
                                                                </span>
                                                            </div>
                                                        </CardContent>

                                                        <CardFooter className="flex items-center justify-end gap-1 border-t pt-2.5 pb-2.5">
                                                            <Button variant="ghost" size="sm" title="Lihat detail & cURL" onClick={() => setSelectedItem({ item, master })}>
                                                                <EyeIcon className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400"
                                                                title="Kelola Allowed Endpoints (Whitelist Sub-Paths)"
                                                                onClick={() => setManagingEndpointsItem(item)}
                                                            >
                                                                <ShieldCheckIcon className="h-4 w-4" />
                                                            </Button>
                                                            <Button variant="ghost" size="sm" asChild title="Kelola Schema API">
                                                                <Link href={itemSchemas(item.id).url}>
                                                                    <FileCodeIcon className="h-4 w-4 text-indigo-500 hover:text-indigo-600" />
                                                                </Link>
                                                            </Button>
                                                            <Button variant="ghost" size="sm" asChild title="Riwayat log & payload">
                                                                <Link href={itemLogs(item.id).url}>
                                                                    <HistoryIcon className="h-4 w-4 text-primary" />
                                                                </Link>
                                                            </Button>
                                                            <Button variant="ghost" size="sm" asChild title="Edit item">
                                                                <Link href={itemEdit(item.id).url}>
                                                                    <PencilIcon className="h-4 w-4" />
                                                                </Link>
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-destructive hover:text-destructive"
                                                                title="Hapus item"
                                                                onClick={() => handleDeleteItem(item.id)}
                                                            >
                                                                <TrashIcon className="h-4 w-4" />
                                                            </Button>
                                                        </CardFooter>
                                                    </Card>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {/* Pagination */}
                        {masterUrls.last_page > 1 && (
                            <div className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-muted-foreground">
                                <span>
                                    Menampilkan {masterUrls.from}–{masterUrls.to} dari {masterUrls.total} Master URL
                                </span>
                                <div className="flex gap-2">
                                    {masterUrls.prev_page_url && (
                                        <Button variant="outline" size="sm" asChild>
                                            <Link href={masterUrls.prev_page_url}>&larr; Sebelumnya</Link>
                                        </Button>
                                    )}
                                    {masterUrls.next_page_url && (
                                        <Button variant="outline" size="sm" asChild>
                                            <Link href={masterUrls.next_page_url}>Berikutnya &rarr;</Link>
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

MasterUrlIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Master & Short URLs', href: masterIndex().url },
    ],
};
