import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from '@inertiajs/react';
import { Check, Copy, FileCode, RefreshCw, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { index as clientRolesIndex } from '@/actions/App/Http/Controllers/SsoClientRoleController';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { copyToClipboard } from '@/hooks/use-copy';
import { buildEnvSnippet, formatCreatedAt } from './types';
import type { SsoClientItem } from './types';

type ApplicationDetailModalProps = {
    client: SsoClientItem | null;
    baseUrl: string;
    onClose: () => void;
    onRegenerateSecret: (client: SsoClientItem) => void;
};

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="grid grid-cols-[180px_1fr] items-center gap-2 px-4 py-2.5">
            <span className="font-medium text-muted-foreground">{label}</span>
            <div className="min-w-0">{children}</div>
        </div>
    );
}

export function ApplicationDetailModal({ client, baseUrl, onClose, onRegenerateSecret }: ApplicationDetailModalProps) {
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [envPreviewOpen, setEnvPreviewOpen] = useState(false);

    const copyText = async (value: string, key: string, label: string) => {
        const ok = await copyToClipboard(value);

        if (ok) {
            setCopiedKey(key);
            toast.success(`${label} copied to clipboard.`);
            window.setTimeout(() => setCopiedKey((current) => (current === key ? null : current)), 2000);
        } else {
            toast.error('Failed to copy to clipboard.');
        }
    };

    const handleCloseDetail = () => {
        setEnvPreviewOpen(false);
        onClose();
    };

    const envSnippet = client ? buildEnvSnippet(baseUrl, client.id, client.client_secret, client.redirect_uris[0] ?? '') : '';

    return (
        <>
            <Dialog open={client !== null} onOpenChange={(nextOpen) => !nextOpen && handleCloseDetail()}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Details</DialogTitle>
                        <DialogDescription className="sr-only">OAuth2 SSO application details and credentials</DialogDescription>
                    </DialogHeader>

                    {client && (
                        <div className="flex flex-col gap-4">
                            <div className="divide-y rounded-md border text-sm">
                                <DetailRow label="Name">
                                    <span className="font-medium">{client.name}</span>
                                </DetailRow>

                                <DetailRow label="Description">
                                    <span>{client.description ?? '-'}</span>
                                </DetailRow>

                                <DetailRow label="Client Id">
                                    <div className="flex items-center gap-2">
                                        <code className="font-mono text-xs break-all">{client.id}</code>
                                        <Button type="button" size="icon" variant="ghost" className="size-7 shrink-0" onClick={() => copyText(client.id, 'detail-id', 'Client ID')}>
                                            {copiedKey === 'detail-id' ? <Check /> : <Copy />}
                                        </Button>
                                    </div>
                                </DetailRow>

                                <DetailRow label="Client secret">
                                    <div className="flex items-center gap-2">
                                        <code className="font-mono text-xs break-all">{client.client_secret ?? '-'}</code>
                                        {client.client_secret && (
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="ghost"
                                                className="size-7 shrink-0"
                                                onClick={() => copyText(client.client_secret ?? '', 'detail-secret', 'Client Secret')}
                                            >
                                                {copiedKey === 'detail-secret' ? <Check /> : <Copy />}
                                            </Button>
                                        )}
                                    </div>
                                </DetailRow>

                                <DetailRow label="Client authentication">
                                    <span>{client.confidential ? 'Required' : 'Not required'}</span>
                                </DetailRow>

                                <DetailRow label="Require Registration">
                                    <span>{client.require_registration ? 'Yes' : 'No'}</span>
                                </DetailRow>

                                <DetailRow label="Trusted Application">
                                    <span>{client.skip_authorization ? 'Yes' : 'No'}</span>
                                </DetailRow>

                                <DetailRow label="Redirect Url">
                                    <code className="font-mono text-xs break-all">{client.redirect_uris[0] ?? '-'}</code>
                                </DetailRow>

                                <DetailRow label="Origin Url">
                                    <code className="font-mono text-xs break-all">{client.origin_url ?? '-'}</code>
                                </DetailRow>

                                <DetailRow label="Logout Url">
                                    <code className="font-mono text-xs break-all">{client.logout_url ?? '-'}</code>
                                </DetailRow>

                                <DetailRow label="Redirect Path">
                                    <span>{client.redirect_path ?? '-'}</span>
                                </DetailRow>

                                <DetailRow label="Logo">{client.logo_url ? <img src={client.logo_url} alt={client.name} className="size-10 rounded object-contain" /> : <span>-</span>}</DetailRow>

                                <DetailRow label="Created">
                                    <span>{formatCreatedAt(client.created_at)}</span>
                                </DetailRow>
                            </div>

                            <DialogFooter className="flex flex-wrap items-center justify-between gap-2 sm:justify-between">
                                <div className="flex items-center gap-2">
                                    <Button type="button" size="sm" variant="outline" onClick={() => setEnvPreviewOpen(true)}>
                                        <FileCode data-icon="inline-start" />
                                        Preview .env
                                    </Button>

                                    <Button type="button" size="sm" variant="outline" onClick={() => onRegenerateSecret(client)}>
                                        <RefreshCw data-icon="inline-start" />
                                        Rotate Secret
                                    </Button>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button type="button" size="sm" variant="secondary" asChild>
                                        <Link href={clientRolesIndex(client.id).url}>
                                            <UserCog data-icon="inline-start" />
                                            Manage Roles ({client.roles_count})
                                        </Link>
                                    </Button>
                                    <Button type="button" size="sm" onClick={handleCloseDetail}>
                                        Close
                                    </Button>
                                </div>
                            </DialogFooter>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={envPreviewOpen && client !== null} onOpenChange={setEnvPreviewOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>.env Configuration Preview</DialogTitle>
                        <DialogDescription>
                            Add these variables to your client application&apos;s <code className="font-mono">.env</code> file for <span className="font-medium text-foreground">{client?.name}</span>.
                        </DialogDescription>
                    </DialogHeader>

                    <pre className="overflow-x-auto rounded-md border bg-muted p-4 font-mono text-xs leading-relaxed text-foreground">{envSnippet}</pre>

                    <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
                        <Button type="button" variant="outline" onClick={() => setEnvPreviewOpen(false)}>
                            Close
                        </Button>
                        <Button type="button" onClick={() => copyText(envSnippet, 'detail-env', '.env snippet')}>
                            {copiedKey === 'detail-env' ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
                            Copy .env
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
