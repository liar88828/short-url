import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { create as masterCreate, edit as masterEdit, index as masterIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { create as itemCreate, edit as itemEdit, logs as itemLogs, schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import { AllowedEndpointsModal } from '@/pages/master-urls/allowed-endpoints-modal';
import { ItemDetailModal } from './item-detail-modal';
import { isItemExpired, useItemShort } from '@/hooks/use-item-short';
import { useMasterUrl } from '@/hooks/use-master-url';
import { ClockIcon, EyeIcon, FileCodeIcon, GlobeIcon, HistoryIcon, LayersIcon, PencilIcon, PlusIcon, ServerIcon, ShieldCheckIcon, TrashIcon } from 'lucide-react';
import type { ItemShort, MasterUrl, PaginatedData } from '@/types';

type Props = {
    masterUrls: PaginatedData<MasterUrl>;
};

export default function MasterUrlIndex({ masterUrls }: Props) {
    const [selectedItem, setSelectedItem] = useState<{
        item: ItemShort;
        master: MasterUrl;
    } | null>(null);
    const [managingEndpointsItem, setManagingEndpointsItem] = useState<ItemShort | null>(null);
    const { deleteItem: handleDeleteItem } = useItemShort();
    const { deleteMaster: handleDeleteMaster } = useMasterUrl();

    return (
        <>
            <Head title="Master & Short URLs" />
            {selectedItem?.item && selectedItem?.master && (
                <ItemDetailModal item={selectedItem?.item} master={selectedItem?.master} open={selectedItem !== null} onClose={() => setSelectedItem(null)} />
            )}
            {managingEndpointsItem && <AllowedEndpointsModal item={managingEndpointsItem} open={managingEndpointsItem !== null} onClose={() => setManagingEndpointsItem(null)} />}

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Master & Short URLs</h1>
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
                ) : (
                    <div className="flex flex-col gap-6">
                        {masterUrls.data.map((master) => {
                            const items = master.item_shorts || [];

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

                                    {/* Items Table */}
                                    <div className="overflow-x-auto p-0">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b bg-muted/20 text-xs text-muted-foreground uppercase">
                                                    <th className="px-5 py-3 text-left font-medium">Nama Item</th>
                                                    <th className="px-5 py-3 text-left font-medium">Short Code &amp; Gateway URL</th>
                                                    <th className="px-5 py-3 text-left font-medium">Status</th>
                                                    <th className="px-5 py-3 text-left font-medium">Kadaluarsa</th>
                                                    <th className="px-5 py-3 text-right font-medium">Aksi</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y">
                                                {items.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                                                            Belum ada short URL item untuk master ini.{' '}
                                                            <Link href={`${itemCreate().url}?master_url_id=${master.id}`} className="text-primary underline hover:opacity-80">
                                                                Buat sekarang
                                                            </Link>
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    items.map((item) => {
                                                        const expired = isItemExpired(item.expired_at);
                                                        const origin = typeof window !== 'undefined' ? window.location.origin : '';
                                                        const gatewayUrl = `${origin}/${item.short_url}`;

                                                        return (
                                                            <tr key={item.id} className="transition-colors hover:bg-muted/30">
                                                                <td className="px-5 py-3.5 font-medium">
                                                                    <div className="flex flex-col gap-1.5">
                                                                        <span>{item.short_name}</span>
                                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                                            {/* Allowed Methods */}
                                                                            {item.allow_method && item.allow_method.length > 0 ? (
                                                                                item.allow_method.map((m) => (
                                                                                    <span key={m} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                                                                                        {m}
                                                                                    </span>
                                                                                ))
                                                                            ) : (
                                                                                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">ALL</span>
                                                                            )}

                                                                            {/* Allowed Endpoints status badge */}
                                                                            {item.allow_endpoints && item.allow_endpoints.length > 0 ? (
                                                                                <span
                                                                                    className="flex cursor-pointer items-center gap-1 rounded border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-400"
                                                                                    onClick={() => setManagingEndpointsItem(item)}
                                                                                    title="Klik untuk kelola allowed endpoints"
                                                                                >
                                                                                    <ShieldCheckIcon className="h-3 w-3" />
                                                                                    {item.allow_endpoints.length} Endpoints
                                                                                </span>
                                                                            ) : (
                                                                                <span
                                                                                    className="flex cursor-pointer items-center gap-1 rounded border border-blue-500/20 bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-600 transition-colors hover:bg-blue-500/20 dark:text-blue-400"
                                                                                    onClick={() => setManagingEndpointsItem(item)}
                                                                                    title="Klik untuk batasi allowed endpoints"
                                                                                >
                                                                                    <GlobeIcon className="h-3 w-3" />
                                                                                    All Endpoints
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="px-5 py-3.5">
                                                                    <div className="flex items-center gap-2">
                                                                        <code className="rounded bg-muted px-2 py-0.5 text-xs font-semibold text-primary">/{item.short_url}</code>
                                                                        <CopyButton text={gatewayUrl} label="Salin URL" />
                                                                    </div>
                                                                </td>
                                                                <td className="px-5 py-3.5">
                                                                    {expired ? (
                                                                        <Badge variant="destructive" className="text-[11px]">
                                                                            Expired
                                                                        </Badge>
                                                                    ) : (
                                                                        <Badge variant="default" className="bg-emerald-600 text-[11px] hover:bg-emerald-700">
                                                                            Active
                                                                        </Badge>
                                                                    )}
                                                                </td>
                                                                <td className="px-5 py-3.5">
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
                                                                </td>
                                                                <td className="px-5 py-3.5 text-right">
                                                                    <div className="flex items-center justify-end gap-1.5">
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            title="Lihat detail & cURL"
                                                                            onClick={() =>
                                                                                setSelectedItem({
                                                                                    item,
                                                                                    master,
                                                                                })
                                                                            }
                                                                        >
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
                                                                </td>
                                                            </tr>
                                                        );
                                                    })
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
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
