import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { index as masterIndex, create as masterCreate, edit as masterEdit, destroy as masterDestroy } from '@/actions/App/Http/Controllers/MasterUrlController';
import { create as itemCreate, edit as itemEdit, destroy as itemDestroy, logs as itemLogs, schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import { AllowedEndpointsModal } from '@/pages/master-urls/allowed-endpoints-modal';
import { ItemDetailModal } from './item-detail-modal';
import
    {
        PlusIcon,
        PencilIcon,
        TrashIcon,
        LinkIcon,
        ClockIcon,
        EyeIcon,
        ExternalLinkIcon,
        CalendarIcon,
        HashIcon,
        GlobeIcon,
        CopyIcon,
        CheckIcon,
        ServerIcon,
        KeyIcon,
        LayersIcon,
        TerminalIcon,
        HistoryIcon,
        FileCodeIcon,
        ShieldCheckIcon,
    } from 'lucide-react';
import type { PaginatedData, MasterUrl, ItemShort } from '@/types';

type Props = {
    masterUrls: PaginatedData<MasterUrl>;
};

export default function MasterUrlIndex ( { masterUrls }: Props )
{
    const [ selectedItem, setSelectedItem ] = useState<{ item: ItemShort; master: MasterUrl } | null>( null );
    const [ managingEndpointsItem, setManagingEndpointsItem ] = useState<ItemShort | null>( null );

    function handleDeleteMaster ( id: number )
    {
        if ( confirm( 'Yakin ingin menghapus Master URL ini beserta semua short item terkait?' ) )
        {
            router.delete( masterDestroy( id ).url );
        }
    }

    function handleDeleteItem ( id: number )
    {
        if ( confirm( 'Yakin ingin menghapus Short URL item ini?' ) )
        {
            router.delete( itemDestroy( id ).url );
        }
    }

    function isExpired ( expiredAt: string | null ): boolean
    {
        if ( !expiredAt ) return false;
        return new Date( expiredAt ) < new Date();
    }

    return (
        <>
            <Head title="Master & Short URLs" />

            <ItemDetailModal
                item={ selectedItem?.item ?? null }
                master={ selectedItem?.master ?? null }
                open={ selectedItem !== null }
                onClose={ () => setSelectedItem( null ) }
            />

            <AllowedEndpointsModal
                item={ managingEndpointsItem }
                open={ managingEndpointsItem !== null }
                onClose={ () => setManagingEndpointsItem( null ) }
            />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */ }
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Master & Short URLs</h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Arsitektur 1 Master URL (Target Backend) &rarr; Banyak Item Short URL (Client Gateways)
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" asChild>
                            <Link href={ itemCreate().url }>
                                <PlusIcon className="mr-1.5 h-4 w-4" />
                                Tambah Short Item
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href={ masterCreate().url }>
                                <PlusIcon className="mr-1.5 h-4 w-4" />
                                Tambah Master URL
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Master URLs List */ }
                { masterUrls.data.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-12 text-center">
                        <LayersIcon className="text-muted-foreground mx-auto mb-4 h-12 w-12 opacity-40" />
                        <h3 className="text-lg font-semibold">Belum ada Master URL</h3>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Buat Master URL terlebih dahulu sebagai target sistem tujuan (original URL &amp; token).
                        </p>
                        <div className="mt-5">
                            <Button asChild>
                                <Link href={ masterCreate().url }>
                                    <PlusIcon className="mr-2 h-4 w-4" />
                                    Buat Master URL Pertama
                                </Link>
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col gap-6">
                        { masterUrls.data.map( ( master ) =>
                        {
                            const items = master.item_shorts || [];

                            return (
                                <div key={ master.id } className="rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden">
                                    {/* Master URL Header Bar */ }
                                    <div className="border-b bg-muted/40 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                        <div className="flex items-start sm:items-center gap-3">
                                            <div className="bg-primary/10 text-primary p-2.5 rounded-lg">
                                                <ServerIcon className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h2 className="font-semibold text-lg">{ master.original_name }</h2>
                                                    <Badge variant="secondary" className="text-xs">
                                                        { items.length } Short URL{ items.length !== 1 ? 's' : '' }
                                                    </Badge>
                                                </div>
                                                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground font-mono truncate max-w-xl">
                                                    <GlobeIcon className="h-3.5 w-3.5 flex-shrink-0" />
                                                    <span className="truncate" title={ master.original_url }>{ master.original_url }</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Master Actions */ }
                                        <div className="flex items-center gap-2 self-end lg:self-center">
                                            <Button size="sm" variant="outline" asChild>
                                                <Link href={ `${ itemCreate().url }?master_url_id=${ master.id }` }>
                                                    <PlusIcon className="mr-1.5 h-3.5 w-3.5" />
                                                    Tambah Item
                                                </Link>
                                            </Button>
                                            <Button size="sm" variant="ghost" asChild>
                                                <Link href={ masterEdit( master.id ).url }>
                                                    <PencilIcon className="h-3.5 w-3.5" />
                                                </Link>
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="text-destructive hover:text-destructive"
                                                onClick={ () => handleDeleteMaster( master.id ) }
                                            >
                                                <TrashIcon className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>

                                    {/* Items Table */ }
                                    <div className="p-0 overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b bg-muted/20 text-xs uppercase text-muted-foreground">
                                                    <th className="px-5 py-3 text-left font-medium">Nama Item</th>
                                                    <th className="px-5 py-3 text-left font-medium">Short Code &amp; Gateway URL</th>
                                                    <th className="px-5 py-3 text-left font-medium">Status</th>
                                                    <th className="px-5 py-3 text-left font-medium">Kadaluarsa</th>
                                                    <th className="px-5 py-3 text-right font-medium">Aksi</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y">
                                                { items.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={ 5 } className="text-muted-foreground py-8 text-center text-xs">
                                                            Belum ada short URL item untuk master ini.{ ' ' }
                                                            <Link
                                                                href={ `${ itemCreate().url }?master_url_id=${ master.id }` }
                                                                className="text-primary underline hover:opacity-80"
                                                            >
                                                                Buat sekarang
                                                            </Link>
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    items.map( ( item ) =>
                                                    {
                                                        const expired = isExpired( item.expired_at );
                                                        const origin = typeof window !== 'undefined' ? window.location.origin : '';
                                                        const gatewayUrl = `${ origin }/${ item.short_url }`;

                                                        return (
                                                            <tr key={ item.id } className="hover:bg-muted/30 transition-colors">
                                                                <td className="px-5 py-3.5 font-medium">
                                                                    <div className="flex flex-col gap-1.5">
                                                                        <span>{ item.short_name }</span>
                                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                                            {/* Allowed Methods */ }
                                                                            { item.allow_method && item.allow_method.length > 0 ? (
                                                                                item.allow_method.map( ( m ) => (
                                                                                    <span
                                                                                        key={ m }
                                                                                        className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-semibold"
                                                                                    >
                                                                                        { m }
                                                                                    </span>
                                                                                ) )
                                                                            ) : (
                                                                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                                                                    ALL
                                                                                </span>
                                                                            ) }

                                                                            {/* Allowed Endpoints status badge */ }
                                                                            { item.allow_endpoints && item.allow_endpoints.length > 0 ? (
                                                                                <span
                                                                                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-medium cursor-pointer hover:bg-emerald-500/20 transition-colors flex items-center gap-1"
                                                                                    onClick={ () => setManagingEndpointsItem( item ) }
                                                                                    title="Klik untuk kelola allowed endpoints"
                                                                                >
                                                                                    <ShieldCheckIcon className="h-3 w-3" />
                                                                                    { item.allow_endpoints.length } Endpoints
                                                                                </span>
                                                                            ) : (
                                                                                <span
                                                                                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-medium cursor-pointer hover:bg-blue-500/20 transition-colors flex items-center gap-1"
                                                                                    onClick={ () => setManagingEndpointsItem( item ) }
                                                                                    title="Klik untuk batasi allowed endpoints"
                                                                                >
                                                                                    <GlobeIcon className="h-3 w-3" />
                                                                                    All Endpoints
                                                                                </span>
                                                                            ) }
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="px-5 py-3.5">
                                                                    <div className="flex items-center gap-2">
                                                                        <code className="bg-muted px-2 py-0.5 rounded text-xs font-semibold text-primary">
                                                                            /{ item.short_url }
                                                                        </code>
                                                                        <CopyButton text={ gatewayUrl } label="Salin URL" />
                                                                    </div>
                                                                </td>
                                                                <td className="px-5 py-3.5">
                                                                    { expired ? (
                                                                        <Badge variant="destructive" className="text-[11px]">Expired</Badge>
                                                                    ) : (
                                                                        <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700 text-[11px]">Active</Badge>
                                                                    ) }
                                                                </td>
                                                                <td className="px-5 py-3.5">
                                                                    { item.expired_at ? (
                                                                        <span className="text-muted-foreground flex items-center gap-1 text-xs">
                                                                            <ClockIcon className="h-3 w-3" />
                                                                            { new Date( item.expired_at ).toLocaleDateString( 'id-ID', {
                                                                                day: '2-digit',
                                                                                month: 'short',
                                                                                year: 'numeric',
                                                                            } ) }
                                                                        </span>
                                                                    ) : (
                                                                        <span className="text-muted-foreground text-xs">—</span>
                                                                    ) }
                                                                </td>
                                                                <td className="px-5 py-3.5 text-right">
                                                                    <div className="flex items-center justify-end gap-1.5">
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            title="Lihat detail & cURL"
                                                                            onClick={ () => setSelectedItem( { item, master } ) }
                                                                        >
                                                                            <EyeIcon className="h-4 w-4" />
                                                                        </Button>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 hover:bg-emerald-500/10"
                                                                            title="Kelola Allowed Endpoints (Whitelist Sub-Paths)"
                                                                            onClick={ () => setManagingEndpointsItem( item ) }
                                                                        >
                                                                            <ShieldCheckIcon className="h-4 w-4" />
                                                                        </Button>
                                                                        <Button variant="ghost" size="sm" asChild title="Kelola Schema & Mock API">
                                                                            <Link href={ itemSchemas( item.id ).url }>
                                                                                <FileCodeIcon className="h-4 w-4 text-indigo-500 hover:text-indigo-600" />
                                                                            </Link>
                                                                        </Button>
                                                                        <Button variant="ghost" size="sm" asChild title="Riwayat log & payload">
                                                                            <Link href={ itemLogs( item.id ).url }>
                                                                                <HistoryIcon className="h-4 w-4 text-primary" />
                                                                            </Link>
                                                                        </Button>
                                                                        <Button variant="ghost" size="sm" asChild title="Edit item">
                                                                            <Link href={ itemEdit( item.id ).url }>
                                                                                <PencilIcon className="h-4 w-4" />
                                                                            </Link>
                                                                        </Button>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            className="text-destructive hover:text-destructive"
                                                                            title="Hapus item"
                                                                            onClick={ () => handleDeleteItem( item.id ) }
                                                                        >
                                                                            <TrashIcon className="h-4 w-4" />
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
                                </div>
                            );
                        } ) }

                        {/* Pagination */ }
                        { masterUrls.last_page > 1 && (
                            <div className="border rounded-xl px-4 py-3 flex items-center justify-between text-sm text-muted-foreground">
                                <span>
                                    Menampilkan { masterUrls.from }–{ masterUrls.to } dari { masterUrls.total } Master URL
                                </span>
                                <div className="flex gap-2">
                                    { masterUrls.prev_page_url && (
                                        <Button variant="outline" size="sm" asChild>
                                            <Link href={ masterUrls.prev_page_url }>&larr; Sebelumnya</Link>
                                        </Button>
                                    ) }
                                    { masterUrls.next_page_url && (
                                        <Button variant="outline" size="sm" asChild>
                                            <Link href={ masterUrls.next_page_url }>Berikutnya &rarr;</Link>
                                        </Button>
                                    ) }
                                </div>
                            </div>
                        ) }
                    </div>
                ) }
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
