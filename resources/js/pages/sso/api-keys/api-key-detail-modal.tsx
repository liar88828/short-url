import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { EvaButton } from '@/components/evangelion/button';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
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
        <EvaDialog open={detailKey !== null} onOpenChange={(open) => !open && onClose()}>
            <EvaDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <EvaDialogHeader>
                    <EvaDialogTitle>Details</EvaDialogTitle>
                    <EvaDialogDescription className="sr-only">API Key details and permissions</EvaDialogDescription>
                </EvaDialogHeader>

                {detailKey && (
                    <div className="flex flex-col gap-4">
                        <div className="divide-y border border-[var(--eu-border-soft)] bg-[var(--eu-surface-2)] text-sm">
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Id</span>
                                <code className="font-mono text-xs break-all">{detailKey.uuid}</code>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] items-center gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Key</span>
                                <div className="flex items-center gap-2">
                                    <code className="font-mono text-xs break-all">{detailKey.plain_key}</code>
                                    <EvaButton size="icon" sfx="confirm" onClick={() => copyText(detailKey.plain_key, 'detail-key', 'API Key')}>
                                        {copiedField === 'detail-key' ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                                    </EvaButton>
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
                                <pre className="overflow-x-auto border border-[var(--eu-border-soft)] bg-[var(--eu-bg)] p-3 font-mono text-xs text-foreground">{detailKey.permissions.join('\n')}</pre>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Allowed IP Addresses</span>
                                <pre className="overflow-x-auto border border-[var(--eu-border-soft)] bg-[var(--eu-bg)] p-3 font-mono text-xs text-foreground">{detailKey.allowed_ips.join('\n')}</pre>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Created</span>
                                <span>{formatDateTime(detailKey.created_at)}</span>
                            </div>
                        </div>

                        <EvaDialogFooter>
                            <EvaButton variant="primary" onClick={onClose}>
                                Close
                            </EvaButton>
                        </EvaDialogFooter>
                    </div>
                )}
            </EvaDialogContent>
        </EvaDialog>
    );
}
