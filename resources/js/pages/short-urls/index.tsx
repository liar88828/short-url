import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { index, create, edit, destroy } from '@/actions/App/Http/Controllers/MasterUrlController';
import { dashboard } from '@/routes';
import { EvaBadge } from '@/components/evangelion/badge';
import { EvaButton } from '@/components/evangelion/button';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { DetailModal } from './detail-modal';
import type { ShortUrl } from './detail-modal';
import { PlusIcon, PencilIcon, TrashIcon, LinkIcon, ClockIcon, EyeIcon } from 'lucide-react';
import type { PaginatedData } from '@/types';

type Props = {
    shortUrls: PaginatedData<ShortUrl>;
};

export default function ShortUrlIndex({ shortUrls }: Props) {
    const [selectedShortUrl, setSelectedShortUrl] = useState<ShortUrl | null>(null);
    const [now] = useState(() => Date.now());

    function handleDelete(id: number) {
        if (confirm('Yakin ingin menghapus Short URL ini?')) {
            router.delete(destroy(id).url);
        }
    }

    function isExpired(expiredAt: string | null): boolean {
        if (!expiredAt) return false;

        return new Date(expiredAt).getTime() < now;
    }

    return (
        <>
            <Head title="Short URLs" />
            {selectedShortUrl && <DetailModal shortUrl={selectedShortUrl} open={selectedShortUrl !== null} onClose={() => setSelectedShortUrl(null)} />}

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Short URLs</h1>
                        <p className="mt-1 text-sm text-muted-foreground">Kelola gateway URL untuk Sistem Magang → Sistem Rahasia</p>
                    </div>
                    <EvaButton variant="primary" asChild>
                        <Link href={create().url}>
                            <PlusIcon className="mr-2 h-4 w-4" />
                            Tambah Short URL
                        </Link>
                    </EvaButton>
                </div>

                {/* Table */}
                <div className="rounded-xl border">
                    <div className="overflow-x-auto">
                        <EvaTable className="w-full text-sm">
                            <EvaTableHeader>
                                <EvaTableRow className="border-b bg-muted/50">
                                    <EvaTableHead className="px-4 py-3 text-left font-medium">Nama</EvaTableHead>
                                    <EvaTableHead className="px-4 py-3 text-left font-medium">Short Code</EvaTableHead>
                                    <EvaTableHead className="px-4 py-3 text-left font-medium">Original URL</EvaTableHead>
                                    <EvaTableHead className="px-4 py-3 text-left font-medium">Status</EvaTableHead>
                                    <EvaTableHead className="px-4 py-3 text-left font-medium">Expires</EvaTableHead>
                                    <EvaTableHead className="px-4 py-3 text-right font-medium">Aksi</EvaTableHead>
                                </EvaTableRow>
                            </EvaTableHeader>
                            <EvaTableBody className="divide-y">
                                {shortUrls.data.length === 0 ? (
                                    <EvaTableRow>
                                        <EvaTableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                                            <LinkIcon className="mx-auto mb-3 h-8 w-8 opacity-40" />
                                            Belum ada Short URL. Buat yang pertama!
                                        </EvaTableCell>
                                    </EvaTableRow>
                                ) : (
                                    shortUrls.data.map((shortUrl) => (
                                        <EvaTableRow key={shortUrl.id} className="transition-colors hover:bg-muted/30">
                                            <EvaTableCell className="px-4 py-3 font-medium">{shortUrl.name}</EvaTableCell>
                                            <EvaTableCell className="px-4 py-3">
                                                <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/{shortUrl.short_code}</code>
                                            </EvaTableCell>
                                            <EvaTableCell className="max-w-xs px-4 py-3">
                                                <span className="block truncate text-xs text-muted-foreground" title={shortUrl.original_url}>
                                                    {shortUrl.original_url}
                                                </span>
                                            </EvaTableCell>
                                            <EvaTableCell className="px-4 py-3">
                                                {isExpired(shortUrl.expired_at) ? <EvaBadge variant="emergency">Expired</EvaBadge> : <EvaBadge variant="mint">Active</EvaBadge>}
                                            </EvaTableCell>
                                            <EvaTableCell className="px-4 py-3">
                                                {shortUrl.expired_at ? (
                                                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                                        <ClockIcon className="h-3 w-3" />
                                                        {new Date(shortUrl.expired_at).toLocaleDateString('id-ID', {
                                                            day: '2-digit',
                                                            month: 'short',
                                                            year: 'numeric',
                                                        })}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">—</span>
                                                )}
                                            </EvaTableCell>
                                            <EvaTableCell className="px-4 py-3 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <EvaButton variant="monolith" size="sm" title="Lihat detail" onClick={() => setSelectedShortUrl(shortUrl)}>
                                                        <EyeIcon className="h-4 w-4" />
                                                    </EvaButton>

                                                    <EvaButton variant="monolith" size="sm" asChild>
                                                        <Link href={edit(shortUrl.id).url}>
                                                            <PencilIcon className="h-4 w-4" />
                                                        </Link>
                                                    </EvaButton>
                                                    <EvaButton variant="emergency" size="sm" onClick={() => handleDelete(shortUrl.id)}>
                                                        <TrashIcon className="h-4 w-4" />
                                                    </EvaButton>
                                                </div>
                                            </EvaTableCell>
                                        </EvaTableRow>
                                    ))
                                )}
                            </EvaTableBody>
                        </EvaTable>
                    </div>

                    {/* Pagination */}
                    {shortUrls.last_page > 1 && (
                        <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
                            <span>
                                Menampilkan {shortUrls.from}–{shortUrls.to} dari {shortUrls.total} data
                            </span>
                            <div className="flex gap-2">
                                {shortUrls.prev_page_url && (
                                    <EvaButton variant="monolith" size="sm" asChild>
                                        <Link href={shortUrls.prev_page_url}>← Sebelumnya</Link>
                                    </EvaButton>
                                )}
                                {shortUrls.next_page_url && (
                                    <EvaButton variant="monolith" size="sm" asChild>
                                        <Link href={shortUrls.next_page_url}>Berikutnya →</Link>
                                    </EvaButton>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

ShortUrlIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Short URLs', href: index().url },
    ],
};
