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
import { useMemo, useState } from 'react';
import { create as itemCreate, edit as itemEdit, logs as itemLogs, schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { create as masterCreate, edit as masterEdit, index as masterIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { CopyButton } from '@/components/copy-button';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaSelect, EvaSelectContent, EvaSelectGroup, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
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

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="GATEWAY REGISTRY" labelJp="登録" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                PROXY ROUTING
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            Master &amp; Short URLs
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Arsitektur 1 Master URL (Target Backend) &rarr; Banyak Item Short URL (Client Gateways)
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Link href={itemCreate().url} className="eu-btn">
                            <PlusIcon className="size-4" />
                            Tambah Short Item
                        </Link>
                        <Link href={masterCreate().url} className="eu-btn" data-variant="primary">
                            <PlusIcon className="size-4" />
                            Tambah Master URL
                        </Link>
                    </div>
                </div>

                {/* Filter & View Mode Toolbar */}
                {masterUrls.data.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                            <div className="relative w-full sm:max-w-xs">
                                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" style={{ color: 'var(--eu-muted)' }} />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari master, URL, short name, kode..."
                                    aria-label="Cari master atau short URL"
                                    className="eu-input h-9 w-full pr-3 pl-9 text-xs"
                                />
                            </div>

                            <EvaSelect value={masterFilter} onValueChange={setMasterFilter}>
                                <EvaSelectTrigger className="w-full sm:w-48" aria-label="Filter Master URL">
                                    <EvaSelectValue placeholder="Semua Master URL" />
                                </EvaSelectTrigger>
                                <EvaSelectContent>
                                    <EvaSelectGroup>
                                        <EvaSelectItem value="all">Semua Master URL</EvaSelectItem>
                                        {masterUrls.data.map((m) => (
                                            <EvaSelectItem key={m.id} value={String(m.id)}>
                                                {m.original_name}
                                            </EvaSelectItem>
                                        ))}
                                    </EvaSelectGroup>
                                </EvaSelectContent>
                            </EvaSelect>

                            <EvaSelect value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
                                <EvaSelectTrigger className="w-full sm:w-36" aria-label="Filter status">
                                    <EvaSelectValue placeholder="Semua Status" />
                                </EvaSelectTrigger>
                                <EvaSelectContent>
                                    <EvaSelectGroup>
                                        <EvaSelectItem value="all">Semua Status</EvaSelectItem>
                                        <EvaSelectItem value="active">Active</EvaSelectItem>
                                        <EvaSelectItem value="expired">Expired</EvaSelectItem>
                                    </EvaSelectGroup>
                                </EvaSelectContent>
                            </EvaSelect>

                            <EvaSelect value={methodFilter} onValueChange={setMethodFilter}>
                                <EvaSelectTrigger className="w-full sm:w-36" aria-label="Filter method">
                                    <EvaSelectValue placeholder="Semua Method" />
                                </EvaSelectTrigger>
                                <EvaSelectContent>
                                    <EvaSelectGroup>
                                        <EvaSelectItem value="all">Semua Method</EvaSelectItem>
                                        <EvaSelectItem value="GET">GET</EvaSelectItem>
                                        <EvaSelectItem value="POST">POST</EvaSelectItem>
                                        <EvaSelectItem value="PUT">PUT</EvaSelectItem>
                                        <EvaSelectItem value="PATCH">PATCH</EvaSelectItem>
                                        <EvaSelectItem value="DELETE">DELETE</EvaSelectItem>
                                    </EvaSelectGroup>
                                </EvaSelectContent>
                            </EvaSelect>

                            {hasActiveFilters && (
                                <button type="button" className="eu-btn" onClick={resetFilters}>
                                    <RotateCcwIcon className="size-3.5" />
                                    Reset
                                </button>
                            )}
                        </div>

                        <div className="eu-seg" role="group" aria-label="Mode tampilan">
                            <button type="button" className="eu-seg-item flex items-center gap-1.5" data-selected={viewMode === 'table' ? '' : undefined} onClick={() => setViewMode('table')}>
                                <TableIcon className="size-3.5" />
                                Table
                            </button>
                            <button type="button" className="eu-seg-item flex items-center gap-1.5" data-selected={viewMode === 'card' ? '' : undefined} onClick={() => setViewMode('card')}>
                                <LayoutGridIcon className="size-3.5" />
                                Card
                            </button>
                        </div>
                    </div>
                )}

                {/* Global Selection Export Bar */}
                {selectedEnvEntries.length > 0 && (
                    <div
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                        style={{
                            border: '1.5px solid var(--eu-accent)',
                            background: 'var(--eu-surface-2)',
                        }}
                    >
                        <span className="font-semibold tracking-wider uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                            {selectedEnvEntries.length} short URL dipilih
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            <button type="button" className="eu-btn" data-variant="nominal" onClick={() => openExportModal('real')}>
                                <DownloadIcon className="size-3.5" />
                                Export Real .env
                            </button>
                            <button type="button" className="eu-btn" data-variant="primary" onClick={() => openExportModal('short')}>
                                <DownloadIcon className="size-3.5" />
                                Export Short / Fake .env
                            </button>
                            <button type="button" className="eu-btn" onClick={() => setSelectedItemIds([])}>
                                Batal pilih semua
                            </button>
                        </div>
                    </div>
                )}

                {/* Master URLs List */}
                {masterUrls.data.length === 0 ? (
                    <div className="p-12 text-center" style={{ border: '1px dashed var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <LayersIcon className="mx-auto mb-4 size-12 opacity-50" style={{ color: 'var(--eu-accent)' }} />
                        <h3 className="text-lg font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif' }}>
                            Belum ada Master URL
                        </h3>
                        <p className="mt-1 text-sm" style={{ color: 'var(--eu-muted)' }}>
                            Buat Master URL terlebih dahulu sebagai target sistem tujuan (original URL &amp; token).
                        </p>
                        <div className="mt-5">
                            <Link href={masterCreate().url} className="eu-btn" data-variant="primary">
                                <PlusIcon className="size-4" />
                                Buat Master URL Pertama
                            </Link>
                        </div>
                    </div>
                ) : filteredMasters.length === 0 ? (
                    <div className="p-12 text-center" style={{ border: '1px dashed var(--eu-border)', background: 'var(--eu-surface)' }}>
                        <SearchIcon className="mx-auto mb-3 size-10 opacity-50" style={{ color: 'var(--eu-accent)' }} />
                        <h3 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif' }}>
                            Tidak ada hasil yang cocok
                        </h3>
                        <p className="mt-1 text-sm" style={{ color: 'var(--eu-muted)' }}>
                            Coba ubah kata kunci pencarian atau reset filter yang aktif.
                        </p>
                        <div className="mt-4">
                            <button type="button" className="eu-btn" onClick={resetFilters}>
                                <RotateCcwIcon className="size-3.5" />
                                Reset Filter
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col gap-6">
                        {filteredMasters.map(({ master, items }) => {
                            const origin = typeof window !== 'undefined' ? window.location.origin : '';

                            return (
                                <div key={master.id} className="overflow-hidden" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                                    {/* Master URL Header Bar */}
                                    <div
                                        className="flex flex-col justify-between gap-4 p-4 sm:p-5 lg:flex-row lg:items-center"
                                        style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}
                                    >
                                        <div className="flex items-start gap-3 sm:items-center">
                                            <div
                                                className="p-2.5"
                                                style={{
                                                    border: '1px solid var(--eu-border)',
                                                    background: 'var(--eu-bg)',
                                                    color: 'var(--eu-accent)',
                                                }}
                                            >
                                                <ServerIcon className="size-5" />
                                            </div>
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h2 className="text-lg font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}>
                                                        {master.original_name}
                                                    </h2>
                                                    <span className="eu-badge" data-variant="blue">
                                                        {items.length} Short URL{items.length !== 1 ? 's' : ''}
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex max-w-xl items-center gap-2 truncate text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                    <GlobeIcon className="size-3.5 shrink-0" />
                                                    <span className="truncate" title={master.original_url}>
                                                        {master.original_url}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Master Actions */}
                                        <div className="flex items-center gap-2 self-end lg:self-center">
                                            <Link href={`${itemCreate().url}?master_url_id=${master.id}`} className="eu-btn">
                                                <PlusIcon className="size-3.5" />
                                                Tambah Item
                                            </Link>
                                            <Link href={masterEdit(master.id).url} className="eu-btn" aria-label={`Edit ${master.original_name}`}>
                                                <PencilIcon className="size-3.5" />
                                            </Link>
                                            <button
                                                type="button"
                                                className="eu-btn"
                                                data-variant="emergency"
                                                aria-label={`Delete ${master.original_name}`}
                                                onClick={() => handleDeleteMaster(master.id)}
                                            >
                                                <TrashIcon className="size-3.5" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Selection Summary Bar */}
                                    {selectedItemIds.some((id) => items.some((item) => item.id === id)) && (
                                        <div
                                            className="flex items-center justify-between px-5 py-2 text-xs"
                                            style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}
                                        >
                                            <span className="font-medium" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                                {items.filter((item) => selectedItemIds.includes(item.id)).length} item dipilih
                                            </span>
                                            <button type="button" className="eu-btn" onClick={() => toggleSelectAllForMaster(items, false)}>
                                                Batal pilih
                                            </button>
                                        </div>
                                    )}

                                    {/* Items View: Table Mode or Card Mode */}
                                    {viewMode === 'table' ? (
                                        <div className="p-0">
                                            <EvaTable>
                                                <EvaTableHeader style={{ background: 'var(--eu-surface-2)' }}>
                                                    <EvaTableRow style={{ borderColor: 'var(--eu-border-soft)' }}>
                                                        <EvaTableHead className="w-10 pl-5">
                                                            <EvaCheckbox
                                                                checked={items.length > 0 && items.every((item) => selectedItemIds.includes(item.id))}
                                                                onCheckedChange={(checked) => toggleSelectAllForMaster(items, Boolean(checked))}
                                                                aria-label={`Pilih semua item untuk ${master.original_name}`}
                                                            />
                                                        </EvaTableHead>
                                                        <EvaTableHead className="font-mono text-xs tracking-wider uppercase">Nama Item</EvaTableHead>
                                                        <EvaTableHead className="font-mono text-xs tracking-wider uppercase">Short Code &amp; Gateway URL</EvaTableHead>
                                                        <EvaTableHead className="font-mono text-xs tracking-wider uppercase">Status</EvaTableHead>
                                                        <EvaTableHead className="font-mono text-xs tracking-wider uppercase">Kadaluarsa</EvaTableHead>
                                                        <EvaTableHead className="pr-5 text-right font-mono text-xs tracking-wider uppercase">Aksi</EvaTableHead>
                                                    </EvaTableRow>
                                                </EvaTableHeader>
                                                <EvaTableBody>
                                                    {items.length === 0 ? (
                                                        <EvaTableRow>
                                                            <EvaTableCell colSpan={6} className="py-8 text-center text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                                Belum ada short URL item untuk master ini.{' '}
                                                                <Link
                                                                    href={`${itemCreate().url}?master_url_id=${master.id}`}
                                                                    className="underline hover:opacity-80"
                                                                    style={{ color: 'var(--eu-accent)' }}
                                                                >
                                                                    Buat sekarang
                                                                </Link>
                                                            </EvaTableCell>
                                                        </EvaTableRow>
                                                    ) : (
                                                        items.map((item) => {
                                                            const expired = isItemExpired(item.expired_at);
                                                            const gatewayUrl = `${origin}/${item.short_url}`;

                                                            return (
                                                                <EvaTableRow key={item.id} style={{ borderColor: 'var(--eu-border-soft)' }}>
                                                                    <EvaTableCell className="pl-5">
                                                                        <EvaCheckbox
                                                                            checked={selectedItemIds.includes(item.id)}
                                                                            onCheckedChange={() => toggleSelectItem(item.id)}
                                                                            aria-label={`Pilih ${item.short_name}`}
                                                                        />
                                                                    </EvaTableCell>
                                                                    <EvaTableCell className="font-medium">
                                                                        <div className="flex flex-col gap-1.5">
                                                                            <span>{item.short_name}</span>
                                                                            <div className="flex flex-wrap items-center gap-1.5">
                                                                                {item.allow_method && item.allow_method.length > 0 ? (
                                                                                    item.allow_method.map((m) => (
                                                                                        <span key={m} className="eu-badge">
                                                                                            {m}
                                                                                        </span>
                                                                                    ))
                                                                                ) : (
                                                                                    <span className="eu-badge">ALL</span>
                                                                                )}

                                                                                {item.allow_endpoints && item.allow_endpoints.length > 0 ? (
                                                                                    <button
                                                                                        type="button"
                                                                                        className="eu-badge cursor-pointer"
                                                                                        data-variant="mint"
                                                                                        onClick={() => setManagingEndpointsItem(item)}
                                                                                        title="Klik untuk kelola allowed endpoints"
                                                                                    >
                                                                                        <ShieldCheckIcon className="mr-1 size-3" />
                                                                                        {item.allow_endpoints.length} Endpoints
                                                                                    </button>
                                                                                ) : (
                                                                                    <button
                                                                                        type="button"
                                                                                        className="eu-badge cursor-pointer"
                                                                                        data-variant="blue"
                                                                                        onClick={() => setManagingEndpointsItem(item)}
                                                                                        title="Klik untuk batasi allowed endpoints"
                                                                                    >
                                                                                        <GlobeIcon className="mr-1 size-3" />
                                                                                        All Endpoints
                                                                                    </button>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </EvaTableCell>
                                                                    <EvaTableCell>
                                                                        <div className="flex items-center gap-2">
                                                                            <code
                                                                                className="px-2 py-0.5 text-xs font-semibold"
                                                                                style={{
                                                                                    fontFamily: 'var(--eva-mono), monospace',
                                                                                    background: 'var(--eu-surface-2)',
                                                                                    border: '1px solid var(--eu-border-soft)',
                                                                                    color: 'var(--eu-accent)',
                                                                                }}
                                                                            >
                                                                                /{item.short_url}
                                                                            </code>
                                                                            <CopyButton text={gatewayUrl} label="Salin URL" />
                                                                        </div>
                                                                    </EvaTableCell>
                                                                    <EvaTableCell>
                                                                        {expired ? (
                                                                            <span className="eu-badge" data-variant="emergency">
                                                                                Expired
                                                                            </span>
                                                                        ) : (
                                                                            <span className="eu-badge" data-variant="mint">
                                                                                Active
                                                                            </span>
                                                                        )}
                                                                    </EvaTableCell>
                                                                    <EvaTableCell>
                                                                        {item.expired_at ? (
                                                                            <span
                                                                                className="flex items-center gap-1 text-xs"
                                                                                style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}
                                                                            >
                                                                                <ClockIcon className="size-3" />
                                                                                {new Date(item.expired_at).toLocaleDateString('id-ID', {
                                                                                    day: '2-digit',
                                                                                    month: 'short',
                                                                                    year: 'numeric',
                                                                                })}
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                                                —
                                                                            </span>
                                                                        )}
                                                                    </EvaTableCell>
                                                                    <EvaTableCell className="pr-5 text-right">
                                                                        <div className="flex items-center justify-end gap-1">
                                                                            <EvaButton variant="monolith" size="sm" title="Lihat detail & cURL" onClick={() => setSelectedItem({ item, master })}>
                                                                                <EyeIcon className="size-4" />
                                                                            </EvaButton>
                                                                            <EvaButton
                                                                                variant="nominal"
                                                                                size="sm"
                                                                                title="Kelola Allowed Endpoints (Whitelist Sub-Paths)"
                                                                                onClick={() => setManagingEndpointsItem(item)}
                                                                            >
                                                                                <ShieldCheckIcon className="size-4" />
                                                                            </EvaButton>
                                                                            <EvaButton variant="monolith" size="sm" asChild title="Kelola Schema API">
                                                                                <Link href={itemSchemas(item.id).url}>
                                                                                    <FileCodeIcon className="size-4" style={{ color: 'var(--eu-blue)' }} />
                                                                                </Link>
                                                                            </EvaButton>
                                                                            <EvaButton variant="monolith" size="sm" asChild title="Riwayat log & payload">
                                                                                <Link href={itemLogs(item.id).url}>
                                                                                    <HistoryIcon className="size-4" style={{ color: 'var(--eu-accent)' }} />
                                                                                </Link>
                                                                            </EvaButton>
                                                                            <EvaButton variant="monolith" size="sm" asChild title="Edit item">
                                                                                <Link href={itemEdit(item.id).url}>
                                                                                    <PencilIcon className="size-4" />
                                                                                </Link>
                                                                            </EvaButton>
                                                                            <EvaButton variant="emergency" size="sm" title="Hapus item" onClick={() => handleDeleteItem(item.id)}>
                                                                                <TrashIcon className="size-4" />
                                                                            </EvaButton>
                                                                        </div>
                                                                    </EvaTableCell>
                                                                </EvaTableRow>
                                                            );
                                                        })
                                                    )}
                                                </EvaTableBody>
                                            </EvaTable>
                                        </div>
                                    ) : items.length === 0 ? (
                                        <div className="py-8 text-center text-xs" style={{ color: 'var(--eu-muted)' }}>
                                            Belum ada short URL item untuk master ini.{' '}
                                            <Link href={`${itemCreate().url}?master_url_id=${master.id}`} className="underline hover:opacity-80" style={{ color: 'var(--eu-accent)' }}>
                                                Buat sekarang
                                            </Link>
                                        </div>
                                    ) : (
                                        <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                                            {items.map((item) => {
                                                const expired = isItemExpired(item.expired_at);
                                                const gatewayUrl = `${origin}/${item.short_url}`;

                                                return (
                                                    <article
                                                        key={item.id}
                                                        className="flex flex-col justify-between"
                                                        style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface-2)' }}
                                                    >
                                                        <div className="flex flex-col gap-3 p-4">
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div className="flex items-start gap-2.5">
                                                                    <EvaCheckbox
                                                                        checked={selectedItemIds.includes(item.id)}
                                                                        onCheckedChange={() => toggleSelectItem(item.id)}
                                                                        aria-label={`Pilih ${item.short_name}`}
                                                                        className="mt-1"
                                                                    />
                                                                    <div className="flex flex-col gap-1">
                                                                        <span
                                                                            className="leading-tight font-bold tracking-wide uppercase"
                                                                            style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-ink)' }}
                                                                        >
                                                                            {item.short_name}
                                                                        </span>
                                                                        <div className="flex items-center gap-1.5">
                                                                            <code
                                                                                className="px-2 py-0.5 text-xs font-semibold"
                                                                                style={{
                                                                                    fontFamily: 'var(--eva-mono), monospace',
                                                                                    background: 'var(--eu-bg)',
                                                                                    border: '1px solid var(--eu-border-soft)',
                                                                                    color: 'var(--eu-accent)',
                                                                                }}
                                                                            >
                                                                                /{item.short_url}
                                                                            </code>
                                                                            <CopyButton text={gatewayUrl} label="Salin URL" />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                {expired ? (
                                                                    <span className="eu-badge shrink-0" data-variant="emergency">
                                                                        Expired
                                                                    </span>
                                                                ) : (
                                                                    <span className="eu-badge shrink-0" data-variant="mint">
                                                                        Active
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div className="flex flex-wrap items-center gap-1.5">
                                                                {item.allow_method && item.allow_method.length > 0 ? (
                                                                    item.allow_method.map((m) => (
                                                                        <span key={m} className="eu-badge">
                                                                            {m}
                                                                        </span>
                                                                    ))
                                                                ) : (
                                                                    <span className="eu-badge">ALL</span>
                                                                )}

                                                                {item.allow_endpoints && item.allow_endpoints.length > 0 ? (
                                                                    <button
                                                                        type="button"
                                                                        className="eu-badge cursor-pointer"
                                                                        data-variant="mint"
                                                                        onClick={() => setManagingEndpointsItem(item)}
                                                                        title="Klik untuk kelola allowed endpoints"
                                                                    >
                                                                        <ShieldCheckIcon className="mr-1 size-3" />
                                                                        {item.allow_endpoints.length} Endpoints
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        type="button"
                                                                        className="eu-badge cursor-pointer"
                                                                        data-variant="blue"
                                                                        onClick={() => setManagingEndpointsItem(item)}
                                                                        title="Klik untuk batasi allowed endpoints"
                                                                    >
                                                                        <GlobeIcon className="mr-1 size-3" />
                                                                        All Endpoints
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <div className="flex items-center gap-1.5 text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                                <ClockIcon className="size-3.5" />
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
                                                        </div>

                                                        <div
                                                            className="flex items-center justify-end gap-1 px-3 py-2"
                                                            style={{ borderTop: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface)' }}
                                                        >
                                                            <EvaButton variant="monolith" size="sm" title="Lihat detail & cURL" onClick={() => setSelectedItem({ item, master })}>
                                                                <EyeIcon className="size-4" />
                                                            </EvaButton>
                                                            <EvaButton
                                                                variant="nominal"
                                                                size="sm"
                                                                title="Kelola Allowed Endpoints (Whitelist Sub-Paths)"
                                                                onClick={() => setManagingEndpointsItem(item)}
                                                            >
                                                                <ShieldCheckIcon className="size-4" />
                                                            </EvaButton>
                                                            <EvaButton variant="monolith" size="sm" asChild title="Kelola Schema API">
                                                                <Link href={itemSchemas(item.id).url}>
                                                                    <FileCodeIcon className="size-4" style={{ color: 'var(--eu-blue)' }} />
                                                                </Link>
                                                            </EvaButton>
                                                            <EvaButton variant="monolith" size="sm" asChild title="Riwayat log & payload">
                                                                <Link href={itemLogs(item.id).url}>
                                                                    <HistoryIcon className="size-4" style={{ color: 'var(--eu-accent)' }} />
                                                                </Link>
                                                            </EvaButton>
                                                            <EvaButton variant="monolith" size="sm" asChild title="Edit item">
                                                                <Link href={itemEdit(item.id).url}>
                                                                    <PencilIcon className="size-4" />
                                                                </Link>
                                                            </EvaButton>
                                                            <EvaButton variant="emergency" size="sm" title="Hapus item" onClick={() => handleDeleteItem(item.id)}>
                                                                <TrashIcon className="size-4" />
                                                            </EvaButton>
                                                        </div>
                                                    </article>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {/* Pagination */}
                        {masterUrls.last_page > 1 && (
                            <div
                                className="flex items-center justify-between px-4 py-3 text-sm"
                                style={{
                                    border: '1px solid var(--eu-border)',
                                    background: 'var(--eu-surface)',
                                    color: 'var(--eu-muted)',
                                    fontFamily: 'var(--eva-mono), monospace',
                                }}
                            >
                                <span>
                                    Menampilkan {masterUrls.from}–{masterUrls.to} dari {masterUrls.total} Master URL
                                </span>
                                <div className="flex gap-2">
                                    {masterUrls.prev_page_url && (
                                        <Link href={masterUrls.prev_page_url} className="eu-btn">
                                            &larr; Sebelumnya
                                        </Link>
                                    )}
                                    {masterUrls.next_page_url && (
                                        <Link href={masterUrls.next_page_url} className="eu-btn">
                                            Berikutnya &rarr;
                                        </Link>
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
