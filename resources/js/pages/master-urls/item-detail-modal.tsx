import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { edit as itemEdit, logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CalendarIcon, ClockIcon, ExternalLinkIcon, GlobeIcon, HistoryIcon, KeyIcon, LinkIcon, PencilIcon, ServerIcon, TerminalIcon } from 'lucide-react';
import type { ItemShort, MasterUrl } from '@/types';

export interface ItemDetailModalProps {
    item: ItemShort;
    master: MasterUrl;
    open: boolean;
    onClose: () => void;
}

export function ItemDetailModal({ item, master, open, onClose }: ItemDetailModalProps) {
    const [now] = useState(() => Date.now());
    const isExpired = item.expired_at ? new Date(item.expired_at).getTime() < now : false;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const fullGatewayUrl = `${origin}/${item.short_url}`;
    const curlSample = `curl -X GET "${fullGatewayUrl}" \\\n  -H "Authorization: Bearer ${item.short_token}"`;

    return (
        <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-base">
                        <LinkIcon className="h-4 w-4 text-primary" />
                        Detail Short URL Item
                    </DialogTitle>
                    <DialogDescription>
                        Informasi gateway untuk <span className="font-semibold text-foreground">{item.short_name}</span>
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-4 py-2 text-sm">
                    {/* Status, Master & Methods */}
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Status:</span>
                                {isExpired ? (
                                    <Badge variant="destructive">Expired</Badge>
                                ) : (
                                    <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700">
                                        Active
                                    </Badge>
                                )}
                            </div>
                            <Badge variant="outline" className="flex items-center gap-1">
                                <ServerIcon className="h-3 w-3" />
                                {master.original_name}
                            </Badge>
                        </div>
                    </div>

                    {/* Allowed Methods & Allowed Endpoints */}
                    <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2">
                        {/* Allowed Methods */}
                        <div className="flex flex-col gap-1.5">
                            <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">Metode HTTP Diizinkan:</span>
                            <div className="flex flex-wrap items-center gap-1">
                                {item.allow_method && item.allow_method.length > 0 ? (
                                    item.allow_method.map((m) => (
                                        <Badge key={m} variant="secondary" className="px-1.5 py-0 font-mono text-[10px]">
                                            {m}
                                        </Badge>
                                    ))
                                ) : (
                                    <Badge variant="secondary" className="px-1.5 py-0 font-mono text-[10px]">
                                        SEMUA (ALL)
                                    </Badge>
                                )}
                            </div>
                        </div>

                        {/* Allowed Endpoints */}
                        <div className="flex flex-col gap-1.5">
                            <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">Allowed Endpoints (Whitelist):</span>
                            <div className="flex flex-wrap items-center gap-1">
                                {item.allow_endpoints && item.allow_endpoints.length > 0 ? (
                                    item.allow_endpoints.map((ep, idx) => (
                                        <Badge
                                            key={idx}
                                            variant="secondary"
                                            className="border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0 font-mono text-[10px] text-emerald-600 dark:text-emerald-400"
                                        >
                                            /{ep}
                                        </Badge>
                                    ))
                                ) : (
                                    <Badge variant="secondary" className="border-blue-500/20 bg-blue-500/10 px-1.5 py-0 font-mono text-[10px] text-blue-600 dark:text-blue-400">
                                        SEMUA SUB-PATH (ALL)
                                    </Badge>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="h-px bg-border" />

                    {/* Gateway Short URL */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                <LinkIcon className="h-3.5 w-3.5" />
                                Gateway URL
                            </span>
                            <CopyButton text={fullGatewayUrl} label="Salin URL" />
                        </div>
                        <div className="flex items-center justify-between gap-2 rounded-md bg-muted px-3 py-2 font-mono text-xs">
                            <span className="font-semibold text-primary">{fullGatewayUrl}</span>
                            <a href={fullGatewayUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground" title="Buka">
                                <ExternalLinkIcon className="h-3.5 w-3.5" />
                            </a>
                        </div>
                    </div>

                    {/* Client Bearer Token */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                <KeyIcon className="h-3.5 w-3.5" />
                                Client Token (short_token)
                            </span>
                            <CopyButton text={item.short_token} label="Salin Token" />
                        </div>
                        <div className="rounded-md bg-muted px-3 py-2 font-mono text-xs break-all text-foreground">{item.short_token}</div>
                    </div>

                    {/* Target Master Info */}
                    <div className="flex flex-col gap-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            <GlobeIcon className="h-3.5 w-3.5" />
                            Target URL Asli (Master)
                        </span>
                        <div className="truncate rounded-md bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">{master.original_url}</div>
                    </div>

                    {/* cURL Example */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                <TerminalIcon className="h-3.5 w-3.5" />
                                Contoh Pemanggilan (cURL)
                            </span>
                            <CopyButton text={curlSample} label="Salin cURL" />
                        </div>
                        <pre className="overflow-x-auto rounded-md bg-zinc-950 p-3 font-mono text-xs text-zinc-200 dark:bg-zinc-900">{curlSample}</pre>
                    </div>

                    {/* Expired & Created */}
                    <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                        <div className="flex flex-col gap-1">
                            <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                <ClockIcon className="h-3 w-3" />
                                Kadaluarsa
                            </span>
                            <span className={`text-xs ${isExpired ? 'font-semibold text-destructive' : 'text-foreground'}`}>
                                {item.expired_at ? new Date(item.expired_at).toLocaleString('id-ID') : 'Tidak ada batas waktu'}
                            </span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <span className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                <CalendarIcon className="h-3 w-3" />
                                Dibuat
                            </span>
                            <span className="text-xs text-foreground">{new Date(item.created_at).toLocaleString('id-ID')}</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t pt-4">
                    <Button variant="outline" size="sm" onClick={onClose}>
                        Tutup
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                        <Link href={itemLogs(item.id).url}>
                            <HistoryIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                            Riwayat Log
                        </Link>
                    </Button>
                    <Button size="sm" asChild>
                        <Link href={itemEdit(item.id).url}>
                            <PencilIcon className="mr-1.5 h-3.5 w-3.5" />
                            Edit Item
                        </Link>
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

export default ItemDetailModal;
