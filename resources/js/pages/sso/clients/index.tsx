import { Head, Link, router, usePage } from '@inertiajs/react';
import { Ban, Check, Copy, Pencil, Plus, Search, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import SsoClientController, { destroy, index, regenerateSecret, toggleRevoke } from '@/actions/App/Http/Controllers/SsoClientController';
import { index as clientRolesIndex } from '@/actions/App/Http/Controllers/SsoClientRoleController';
import { index as ssoUsersIndex } from '@/actions/App/Http/Controllers/SsoUserManagementController';
import { EvaButton } from '@/components/evangelion/button';
import { EvaInputSearch } from '@/components/evangelion/input';
import { EvaPagination } from '@/components/evangelion/pagination';
import { EvaSelect, EvaSelectContent, EvaSelectGroup, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { playSfx } from '@/components/evangelion/sfx';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { EvaTooltip, EvaTooltipContent, EvaTooltipTrigger } from '@/components/evangelion/tooltip';
import { copyToClipboard } from '@/hooks/use-copy';
import { ApplicationDetailModal } from './application-detail-modal';
import { ApplicationFormModal } from './application-form-modal';
import { buildSsoClientEnvSnippet as buildEnvSnippet } from '@/lib/env-export';
import type { CreatedClientFlash, SsoClientItem } from './types';

type PaginatedClients = {
    data: SsoClientItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
};

type Props = {
    clients: PaginatedClients;
    filters: {
        search: string;
        per_page: number;
    };
    baseUrl: string;
};

// function buildPageNumbers(current: number, last: number): number[] {
//     const start = Math.max(1, current - 2);
//     const end = Math.min(last, current + 2);
//     const pages: number[] = [];

//     for (let page = start; page <= end; page += 1) {
//         pages.push(page);
//     }

//     return pages;
// }

export default function SsoClientsIndex({ clients, filters, baseUrl }: Props) {
    const page = usePage<{ flash?: { createdClient?: CreatedClientFlash | null } }>();
    const flashedClient = page.props.flash?.createdClient ?? null;

    const [search, setSearch] = useState(filters.search);
    const [formDialogOpen, setFormDialogOpen] = useState(false);
    const [editingClient, setEditingClient] = useState<SsoClientItem | null>(null);
    const [detailClient, setDetailClient] = useState<SsoClientItem | null>(null);
    const [copiedFlash, setCopiedFlash] = useState(false);
    const isInitialMount = useRef(true);

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;

            return;
        }

        const timer = window.setTimeout(() => {
            router.get(index().url, { search: search || undefined, per_page: filters.per_page }, { preserveState: true, preserveScroll: true, replace: true });
        }, 300);

        return () => window.clearTimeout(timer);
    }, [search, filters.per_page]);

    const handlePerPageChange = (value: string) => {
        router.get(index().url, { search: search || undefined, per_page: Number.parseInt(value, 10) }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const goToPage = (pageNumber: number) => {
        if (pageNumber < 1 || pageNumber > clients.last_page || pageNumber === clients.current_page) {
            return;
        }

        playSfx('select');
        router.get(index().url, { search: search || undefined, per_page: filters.per_page, page: pageNumber }, { preserveState: true, preserveScroll: true });
    };

    const copyFlashSnippet = async (value: string) => {
        const ok = await copyToClipboard(value);

        if (ok) {
            playSfx('confirm');
            setCopiedFlash(true);
            toast.success('.env snippet copied to clipboard.');
            window.setTimeout(() => setCopiedFlash(false), 2000);
        } else {
            playSfx('alert');
            toast.error('Failed to copy to clipboard.');
        }
    };

    const openCreateDialog = () => {
        playSfx('click');
        setEditingClient(null);
        setFormDialogOpen(true);
    };

    const openEditDialog = (client: SsoClientItem) => {
        playSfx('click');
        setEditingClient(client);
        setFormDialogOpen(true);
    };

    const handleToggleRevoke = (client: SsoClientItem) => {
        const action = client.revoked ? 'restore' : 'revoke';

        if (!window.confirm(`Are you sure you want to ${action} "${client.name}"?`)) {
            return;
        }

        playSfx('alert');
        router.post(
            toggleRevoke(client.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success(client.revoked ? 'Application restored.' : 'Application revoked.'),
            },
        );
    };

    const handleRegenerateSecret = (client: SsoClientItem) => {
        if (!window.confirm(`Regenerate the client secret for "${client.name}"? The existing secret will stop working immediately.`)) {
            return;
        }

        playSfx('alert');
        router.post(
            regenerateSecret(client.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setDetailClient(null);
                    toast.success('Client secret regenerated.');
                },
            },
        );
    };

    const handleDelete = (client: SsoClientItem) => {
        if (!window.confirm(`Delete application "${client.name}" and all its roles and active tokens?`)) {
            return;
        }

        playSfx('alert');
        router.delete(destroy(client.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Application deleted.'),
        });
    };

    // const pageNumbers = buildPageNumbers(clients.current_page, clients.last_page);

    return (
        <>
            <Head title="Applications" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="OAUTH2 CLIENTS" labelJp="連携端末" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                OIDC // PASSPORT
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            Applications
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Register OAuth2/OIDC client applications, credentials, redirect URIs, and app-specific roles.
                        </p>
                    </div>
                </div>

                {flashedClient && (
                    <div className="p-4" style={{ border: '1.5px solid var(--eu-mint)', background: 'var(--eu-surface-2)' }}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-sm font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-mint)' }}>
                                <ShieldCheck className="size-4" />
                                <span>Client Credentials Ready — {flashedClient.name}</span>
                            </div>
                            <button
                                type="button"
                                className="eu-btn"
                                data-variant="nominal"
                                style={{ padding: '4px 10px', fontSize: '11px' }}
                                onClick={() => copyFlashSnippet(buildEnvSnippet(baseUrl, flashedClient.id, flashedClient.secret, flashedClient.redirect_uri))}
                            >
                                {copiedFlash ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                                Copy .env
                            </button>
                        </div>
                        <pre
                            className="mt-3 overflow-x-auto p-3 text-xs"
                            style={{
                                border: '1px solid var(--eu-border-soft)',
                                background: 'var(--eu-bg)',
                                color: 'var(--eu-ink)',
                                fontFamily: 'var(--eva-mono), monospace',
                            }}
                        >
                            {buildEnvSnippet(baseUrl, flashedClient.id, flashedClient.secret, flashedClient.redirect_uri)}
                        </pre>
                    </div>
                )}

                {/* Table Panel */}
                <div className="overflow-hidden" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-wrap items-center justify-between gap-4 p-4" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                        <div className="flex items-center gap-2 text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                            <span>Show</span>
                            <EvaSelect value={String(filters.per_page)} onValueChange={handlePerPageChange}>
                                <EvaSelectTrigger className="w-20">
                                    <EvaSelectValue />
                                </EvaSelectTrigger>
                                <EvaSelectContent>
                                    <EvaSelectGroup>
                                        <EvaSelectItem value="10">10</EvaSelectItem>
                                        <EvaSelectItem value="25">25</EvaSelectItem>
                                        <EvaSelectItem value="50">50</EvaSelectItem>
                                        <EvaSelectItem value="100">100</EvaSelectItem>
                                    </EvaSelectGroup>
                                </EvaSelectContent>
                            </EvaSelect>
                            <span>entries</span>
                        </div>

                        <EvaInputSearch containerClassName="max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search applications..." />

                        <div className="flex justify-end">
                            <button type="button" className="eu-btn" data-variant="primary" onClick={openCreateDialog}>
                                <Plus className="size-3.5" />
                                Add application
                            </button>
                        </div>
                    </div>

                    <EvaTable>
                        <EvaTableHeader>
                            <EvaTableRow>
                                <EvaTableHead className="pl-6">Name</EvaTableHead>
                                <EvaTableHead>Id</EvaTableHead>
                                <EvaTableHead className="w-24">Roles</EvaTableHead>
                                <EvaTableHead className="w-24">Users</EvaTableHead>
                                <EvaTableHead className="pr-6 text-right">Action</EvaTableHead>
                            </EvaTableRow>
                        </EvaTableHeader>
                        <EvaTableBody>
                            {clients.data.length === 0 ? (
                                <EvaTableRow>
                                    <EvaTableCell colSpan={5} className="py-10 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                        No applications found.
                                    </EvaTableCell>
                                </EvaTableRow>
                            ) : (
                                clients.data.map((client) => (
                                    <EvaTableRow key={client.id}>
                                        <EvaTableCell className="pl-6">
                                            <div className="flex items-center gap-2 font-medium">
                                                <span>{client.name}</span>
                                                {client.revoked && (
                                                    <span className="eu-badge" data-variant="emergency">
                                                        Revoked
                                                    </span>
                                                )}
                                            </div>
                                        </EvaTableCell>
                                        <EvaTableCell>
                                            <code className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                {client.id}
                                            </code>
                                        </EvaTableCell>
                                        <EvaTableCell>
                                            <Link href={clientRolesIndex(client.id).url} className="eu-badge" data-variant="blue">
                                                {client.roles_count}
                                            </Link>
                                        </EvaTableCell>
                                        <EvaTableCell>
                                            <Link href={ssoUsersIndex().url} className="eu-badge" data-variant="mint">
                                                {client.users_count}
                                            </Link>
                                        </EvaTableCell>
                                        <EvaTableCell className="pr-6 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton size="icon" onClick={() => setDetailClient(client)} aria-label={`View details for ${client.name}`}>
                                                                <Search className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>Application details</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton size="icon" onClick={() => openEditDialog(client)} aria-label={`Edit ${client.name}`}>
                                                                <Pencil className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>Edit application</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton render={<Link href={clientRolesIndex(client.id).url} />} size="icon" aria-label={`Manage roles for ${client.name}`}>
                                                                <UserCog className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>Manage roles ({client.roles_count})</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton
                                                                size="icon"
                                                                sfx="alert"
                                                                onClick={() => handleToggleRevoke(client)}
                                                                aria-label={client.revoked ? `Restore ${client.name}` : `Revoke ${client.name}`}
                                                            >
                                                                <Ban className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>{client.revoked ? 'Restore application' : 'Revoke application'}</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger
                                                        render={
                                                            <EvaButton size="icon" variant="emergency" sfx="alert" onClick={() => handleDelete(client)} aria-label={`Delete ${client.name}`}>
                                                                <Trash2 className="size-3.5" />
                                                            </EvaButton>
                                                        }
                                                    />
                                                    <EvaTooltipContent>Delete application</EvaTooltipContent>
                                                </EvaTooltip>
                                            </div>
                                        </EvaTableCell>
                                    </EvaTableRow>
                                ))
                            )}
                        </EvaTableBody>
                    </EvaTable>

                    <EvaPagination from={clients.from} to={clients.to} total={clients.total} currentPage={clients.current_page} lastPage={clients.last_page} onPageChange={goToPage} />
                </div>
            </div>

            <ApplicationFormModal open={formDialogOpen} client={editingClient} onClose={() => setFormDialogOpen(false)} />

            <ApplicationDetailModal client={detailClient} baseUrl={baseUrl} onClose={() => setDetailClient(null)} onRegenerateSecret={handleRegenerateSecret} />
        </>
    );
}

SsoClientsIndex.layout = {
    breadcrumbs: [
        { title: 'SSO', href: '#' },
        { title: 'SSO Applications', href: SsoClientController.index().url },
    ],
};
