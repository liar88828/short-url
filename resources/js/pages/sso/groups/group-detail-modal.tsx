import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { copyToClipboard } from '@/hooks/use-copy';
import type { SsoGroupRow } from './types';
import { formatCreatedAt } from './types';

type Props = {
    detailGroup: SsoGroupRow | null;
    onClose: () => void;
};

export function GroupDetailModal({ detailGroup, onClose }: Props) {
    const [copiedId, setCopiedId] = useState(false);

    const copyUuid = async (uuid: string) => {
        const ok = await copyToClipboard(uuid);

        if (ok) {
            setCopiedId(true);
            toast.success('Group ID copied.');
            window.setTimeout(() => setCopiedId(false), 2000);
        } else {
            toast.error('Failed to copy.');
        }
    };

    return (
        <Dialog open={detailGroup !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Details</DialogTitle>
                    <DialogDescription className="sr-only">SSO group details and assigned application roles</DialogDescription>
                </DialogHeader>

                {detailGroup && (
                    <div className="flex flex-col gap-5">
                        <div className="divide-y rounded-md border text-sm">
                            <div className="grid grid-cols-[160px_1fr] items-center gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Id</span>
                                <div className="flex items-center gap-2">
                                    <code className="font-mono text-xs break-all">{detailGroup.uuid}</code>
                                    <Button type="button" size="icon" variant="ghost" className="size-7 shrink-0" onClick={() => copyUuid(detailGroup.uuid)}>
                                        {copiedId ? <Check /> : <Copy />}
                                    </Button>
                                </div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Name</span>
                                <span className="font-medium">{detailGroup.name}</span>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                <span className="font-medium text-muted-foreground">Created</span>
                                <span>{formatCreatedAt(detailGroup.created_at)}</span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <h3 className="text-sm font-semibold">Application Roles</h3>
                            {detailGroup.application_roles.length === 0 ? (
                                <p className="rounded-md border px-4 py-3 text-sm text-muted-foreground">No application roles assigned to this group.</p>
                            ) : (
                                <div className="divide-y rounded-md border text-sm">
                                    {detailGroup.application_roles.map((entry) => (
                                        <div key={entry.client_name} className="grid grid-cols-[160px_1fr] gap-2 px-4 py-2.5">
                                            <span className="font-medium text-muted-foreground">{entry.client_name}</span>
                                            <span>{entry.roles.map((r) => r.slug).join(', ')}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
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
