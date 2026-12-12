import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { copyToClipboard } from '@/hooks/use-copy';
import type { ApiKeyRow } from './types';
import { formatDateTime } from './types';

type Props = {
    detailKey: ApiKeyRow | null;
    onClose: () => void;
    baseV1Url: string;
};

export function ApiKeyDetailModal({ detailKey, onClose, baseV1Url }: Props) {
    const [copiedField, setCopiedField] = useState<string | null>(null);

    const copyText = async (value: string, key: string, label: string) => {
        const ok = await copyToClipboard(value);

        if (ok) {
            setCopiedField(key);
            toast.success(`${label} copied.`);
            window.setTimeout(() => setCopiedField((current) => (current === key ? null : current)), 2000);
        } else {
            toast.error('Failed to copy to clipboard.');
        }
    };

    return (
        <Dialog open={detailKey !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Details</DialogTitle>
                    <DialogDescription className="sr-only">API Key details and permissions</DialogDescription>
                </DialogHeader>

                {detailKey && (
                    <div className="flex flex-col gap-4">
                        <div className="divide-y rounded-md border text-sm">
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Id</span>
                                <code className="font-mono text-xs break-all">{detailKey.uuid}</code>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] items-center gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Key</span>
                                <div className="flex items-center gap-2">
                                    <code className="font-mono text-xs break-all">{detailKey.plain_key}</code>
                                    <Button type="button" size="icon" variant="ghost" className="size-7 shrink-0" onClick={() => copyText(detailKey.plain_key, 'detail-key', 'API Key')}>
                                        {copiedField === 'detail-key' ? <Check /> : <Copy />}
                                    </Button>
                                </div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Name</span>
                                <span className="font-medium">{detailKey.name}</span>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Base URL</span>
                                <code className="font-mono text-xs break-all">{baseV1Url}</code>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Provider</span>
                                <code className="font-mono text-xs break-all">{detailKey.provider ?? '-'}</code>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Rate limit</span>
                                <span>
                                    {detailKey.rate_limit} <em className="text-muted-foreground">requests per minute</em>
                                </span>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Permissions</span>
                                <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs text-foreground">{detailKey.permissions.join('\n')}</pre>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Allowed IP Addresses</span>
                                <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs text-foreground">{detailKey.allowed_ips.join('\n')}</pre>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Created</span>
                                <span>{formatDateTime(detailKey.created_at)}</span>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" onClick={onClose}>
                                Close
                            </Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
