import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { edit } from '@/actions/App/Http/Controllers/MasterUrlController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { LinkIcon, HashIcon, GlobeIcon, ExternalLinkIcon, ClockIcon, CalendarIcon, PencilIcon } from 'lucide-react';

export type ShortUrl = {
    id: number;
    name: string;
    short_code: string;
    original_url: string;
    expired_at: string | null;
    created_at: string;
};

export interface DetailModalProps {
    shortUrl: ShortUrl;
    open: boolean;
    onClose: () => void;
}

export function DetailModal({ shortUrl, open, onClose }: DetailModalProps) {
    const [now] = useState(() => Date.now());
    const isExpired = shortUrl.expired_at ? new Date(shortUrl.expired_at).getTime() < now : false;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shortLink = `${origin}/${shortUrl.short_code}`;

    return (
        <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-base">
                        <LinkIcon className="h-4 w-4 text-primary" />
                        Detail Short URL
                    </DialogTitle>
                    <DialogDescription>
                        Informasi lengkap untuk <span className="font-medium text-foreground">{shortUrl.name}</span>
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-4 py-2">
                    {/* Status */}
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Status</span>
                        {isExpired ? (
                            <Badge variant="destructive">Expired</Badge>
                        ) : (
                            <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700">
                                Active
                            </Badge>
                        )}
                    </div>

                    <div className="h-px bg-border" />

                    {/* Name */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <HashIcon className="h-3 w-3" />
                            Nama
                        </span>
                        <span className="font-medium">{shortUrl.name}</span>
                    </div>

                    {/* Short URL */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <LinkIcon className="h-3 w-3" />
                            Short URL
                        </span>
                        <div className="flex items-center justify-between gap-2 rounded-md bg-muted px-3 py-2">
                            <code className="text-sm font-semibold text-primary">/{shortUrl.short_code}</code>
                            <a href={shortLink} target="_blank" rel="noopener noreferrer" className="text-muted-foreground transition-colors hover:text-foreground" title="Buka di tab baru">
                                <ExternalLinkIcon className="h-3.5 w-3.5" />
                            </a>
                        </div>
                    </div>

                    {/* Original URL */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <GlobeIcon className="h-3 w-3" />
                            Original URL
                        </span>
                        <div className="flex items-center justify-between gap-2 rounded-md bg-muted px-3 py-2">
                            <span className="truncate text-xs text-muted-foreground" title={shortUrl.original_url}>
                                {shortUrl.original_url}
                            </span>
                            <a
                                href={shortUrl.original_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                                title="Buka URL asli"
                            >
                                <ExternalLinkIcon className="h-3.5 w-3.5" />
                            </a>
                        </div>
                    </div>

                    {/* Expired At */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <ClockIcon className="h-3 w-3" />
                            Tanggal Kadaluarsa
                        </span>
                        {shortUrl.expired_at ? (
                            <span className={`text-sm font-medium ${isExpired ? 'text-destructive' : ''}`}>
                                {new Date(shortUrl.expired_at).toLocaleDateString('id-ID', {
                                    weekday: 'long',
                                    day: '2-digit',
                                    month: 'long',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                                {isExpired && ' (Sudah kadaluarsa)'}
                            </span>
                        ) : (
                            <span className="text-sm text-muted-foreground">Tidak ada batas waktu</span>
                        )}
                    </div>

                    {/* Created At */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <CalendarIcon className="h-3 w-3" />
                            Dibuat
                        </span>
                        <span className="text-sm">
                            {new Date(shortUrl.created_at).toLocaleDateString('id-ID', {
                                weekday: 'long',
                                day: '2-digit',
                                month: 'long',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </span>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t pt-4">
                    <Button variant="outline" size="sm" onClick={onClose}>
                        Tutup
                    </Button>
                    <Button size="sm" asChild>
                        <Link href={edit(shortUrl.id).url}>
                            <PencilIcon className="mr-1.5 h-3.5 w-3.5" />
                            Edit
                        </Link>
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

export default DetailModal;
