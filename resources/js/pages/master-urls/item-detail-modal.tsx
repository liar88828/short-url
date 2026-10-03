import { Link } from '@inertiajs/react';
import { logs as itemLogs, edit as itemEdit } from '@/actions/App/Http/Controllers/ItemShortController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import {
    LinkIcon,
    ServerIcon,
    KeyIcon,
    GlobeIcon,
    TerminalIcon,
    ClockIcon,
    CalendarIcon,
    HistoryIcon,
    PencilIcon,
    ExternalLinkIcon,
} from 'lucide-react';
import type { MasterUrl, ItemShort } from '@/types';

export interface ItemDetailModalProps {
    item: ItemShort | null;
    master: MasterUrl | null;
    open: boolean;
    onClose: () => void;
}

export function ItemDetailModal({
    item,
    master,
    open,
    onClose,
}: ItemDetailModalProps) {
    if (!item || !master) return null;

    const isExpired = item.expired_at ? new Date(item.expired_at) < new Date() : false;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const fullGatewayUrl = `${origin}/${item.short_url}`;
    const curlSample = `curl -X GET "${fullGatewayUrl}" \\\n  -H "Authorization: Bearer ${item.short_token}"`;

    return (
        <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
            <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-base">
                        <LinkIcon className="text-primary h-4 w-4" />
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
                                <span className="text-muted-foreground text-xs font-medium uppercase tracking-wider">Status:</span>
                                {isExpired ? (
                                    <Badge variant="destructive">Expired</Badge>
                                ) : (
                                    <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700">Active</Badge>
                                )}
                            </div>
                            <Badge variant="outline" className="flex items-center gap-1">
                                <ServerIcon className="h-3 w-3" />
                                {master.original_name}
                            </Badge>
                        </div>
                    </div>

                    {/* Allowed Methods & Allowed Endpoints */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg border bg-muted/20">
                        {/* Allowed Methods */}
                        <div className="flex flex-col gap-1.5">
                            <span className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">Metode HTTP Diizinkan:</span>
                            <div className="flex items-center gap-1 flex-wrap">
                                {item.allow_method && item.allow_method.length > 0 ? (
                                    item.allow_method.map((m) => (
                                        <Badge key={m} variant="secondary" className="font-mono text-[10px] px-1.5 py-0">
                                            {m}
                                        </Badge>
                                    ))
                                ) : (
                                    <Badge variant="secondary" className="font-mono text-[10px] px-1.5 py-0">
                                        SEMUA (ALL)
                                    </Badge>
                                )}
                            </div>
                        </div>

                        {/* Allowed Endpoints */}
                        <div className="flex flex-col gap-1.5">
                            <span className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">Allowed Endpoints (Whitelist):</span>
                            <div className="flex items-center gap-1 flex-wrap">
                                {item.allow_endpoints && item.allow_endpoints.length > 0 ? (
                                    item.allow_endpoints.map((ep, idx) => (
                                        <Badge key={idx} variant="secondary" className="font-mono text-[10px] px-1.5 py-0 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                                            /{ep}
                                        </Badge>
                                    ))
                                ) : (
                                    <Badge variant="secondary" className="font-mono text-[10px] px-1.5 py-0 bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20">
                                        SEMUA SUB-PATH (ALL)
                                    </Badge>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="bg-border h-px" />

                    {/* Gateway Short URL */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider">
                                <LinkIcon className="h-3.5 w-3.5" />
                                Gateway URL
                            </span>
                            <CopyButton text={fullGatewayUrl} label="Salin URL" />
                        </div>
                        <div className="bg-muted flex items-center justify-between gap-2 rounded-md px-3 py-2 font-mono text-xs">
                            <span className="text-primary font-semibold">{fullGatewayUrl}</span>
                            <a
                                href={fullGatewayUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-muted-foreground hover:text-foreground"
                                title="Buka"
                            >
                                <ExternalLinkIcon className="h-3.5 w-3.5" />
                            </a>
                        </div>
                    </div>

                    {/* Client Bearer Token */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider">
                                <KeyIcon className="h-3.5 w-3.5" />
                                Client Token (short_token)
                            </span>
                            <CopyButton text={item.short_token} label="Salin Token" />
                        </div>
                        <div className="bg-muted break-all rounded-md px-3 py-2 font-mono text-xs text-foreground">
                            {item.short_token}
                        </div>
                    </div>

                    {/* Target Master Info */}
                    <div className="flex flex-col gap-1.5">
                        <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider">
                            <GlobeIcon className="h-3.5 w-3.5" />
                            Target URL Asli (Master)
                        </span>
                        <div className="bg-muted truncate rounded-md px-3 py-2 font-mono text-xs text-muted-foreground">
                            {master.original_url}
                        </div>
                    </div>

                    {/* cURL Example */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider">
                                <TerminalIcon className="h-3.5 w-3.5" />
                                Contoh Pemanggilan (cURL)
                            </span>
                            <CopyButton text={curlSample} label="Salin cURL" />
                        </div>
                        <pre className="bg-zinc-950 text-zinc-200 dark:bg-zinc-900 overflow-x-auto rounded-md p-3 font-mono text-xs">
                            {curlSample}
                        </pre>
                    </div>

                    {/* Expired & Created */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="flex flex-col gap-1">
                            <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider">
                                <ClockIcon className="h-3 w-3" />
                                Kadaluarsa
                            </span>
                            <span className={`text-xs ${isExpired ? 'text-destructive font-semibold' : 'text-foreground'}`}>
                                {item.expired_at ? new Date(item.expired_at).toLocaleString('id-ID') : 'Tidak ada batas waktu'}
                            </span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider">
                                <CalendarIcon className="h-3 w-3" />
                                Dibuat
                            </span>
                            <span className="text-xs text-foreground">
                                {new Date(item.created_at).toLocaleString('id-ID')}
                            </span>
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
