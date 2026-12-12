import { useEffect, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Ban, Check, Copy, KeyRound, Pencil, Plus, Search, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { destroy, index, regenerateSecret, toggleRevoke } from '@/actions/App/Http/Controllers/SsoClientController';
import { index as clientRolesIndex } from '@/actions/App/Http/Controllers/SsoClientRoleController';
import { index as ssoUsersIndex } from '@/actions/App/Http/Controllers/SsoUserManagementController';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { copyToClipboard } from '@/hooks/use-copy';
import { ApplicationDetailModal } from './application-detail-modal';
import { ApplicationFormModal } from './application-form-modal';
import { buildEnvSnippet } from './types';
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

function buildPageNumbers(current: number, last: number): number[] {
    const start = Math.max(1, current - 2);
    const end = Math.min(last, current + 2);
    const pages: number[] = [];

    for (let page = start; page <= end; page += 1) {
        pages.push(page);
    }

    return pages;
}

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

        router.get(index().url, { search: search || undefined, per_page: filters.per_page, page: pageNumber }, { preserveState: true, preserveScroll: true });
    };

    const copyFlashSnippet = async (value: string) => {
        const ok = await copyToClipboard(value);

        if (ok) {
            setCopiedFlash(true);
            toast.success('.env snippet copied to clipboard.');
            window.setTimeout(() => setCopiedFlash(false), 2000);
        } else {
            toast.error('Failed to copy to clipboard.');
        }
    };

    const openCreateDialog = () => {
        setEditingClient(null);
        setFormDialogOpen(true);
    };

    const openEditDialog = (client: SsoClientItem) => {
        setEditingClient(client);
        setFormDialogOpen(true);
    };

    const handleToggleRevoke = (client: SsoClientItem) => {
        const action = client.revoked ? 'restore' : 'revoke';

        if (!window.confirm(`Are you sure you want to ${action} "${client.name}"?`)) {
            return;
        }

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

        router.delete(destroy(client.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Application deleted.'),
        });
    };

    const pageNumbers = buildPageNumbers(clients.current_page, clients.last_page);

    return (
        <>
            <Head title="Applications" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <KeyRound className="size-6 text-primary" />
                            <h1 className="text-xl font-bold tracking-tight uppercase">Applications</h1>
                        </div>
                        <p className="text-sm text-muted-foreground">Register OAuth2/OIDC client applications, credentials, redirect URIs, and app-specific roles.</p>
                    </div>
                    <p className="text-xs text-muted-foreground">Home &gt; Applications</p>
                </div>

                {flashedClient && (
                    <Alert className="border-primary/40 bg-primary/5">
                        <ShieldCheck className="size-4 text-primary" />
                        <AlertTitle className="flex items-center justify-between gap-2">
                            <span>Client Credentials Ready — {flashedClient.name}</span>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => copyFlashSnippet(buildEnvSnippet(baseUrl, flashedClient.id, flashedClient.secret, flashedClient.redirect_uri))}
                            >
                                {copiedFlash ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
                                Copy .env
                            </Button>
                        </AlertTitle>
                        <AlertDescription className="mt-2 flex flex-col gap-2">
                            <pre className="overflow-x-auto rounded-md border bg-background p-3 font-mono text-xs text-foreground">
                                {buildEnvSnippet(baseUrl, flashedClient.id, flashedClient.secret, flashedClient.redirect_uri)}
                            </pre>
                        </AlertDescription>
                    </Alert>
                )}

                <Card>
                    <CardHeader className="flex flex-col gap-4 pb-4">
                        <div className="flex justify-end">
                            <Button onClick={openCreateDialog}>
                                <Plus data-icon="inline-start" />
                                Add application
                            </Button>
                        </div>

                        <Separator />

                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <span>Show</span>
                                <Select value={String(filters.per_page)} onValueChange={handlePerPageChange}>
                                    <SelectTrigger className="w-20">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            <SelectItem value="10">10</SelectItem>
                                            <SelectItem value="25">25</SelectItem>
                                            <SelectItem value="50">50</SelectItem>
                                            <SelectItem value="100">100</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                                <span>entries</span>
                            </div>

                            <div className="relative w-full max-w-xs">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search applications..." className="pl-9" />
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    <TableHead className="pl-6">Name</TableHead>
                                    <TableHead>Id</TableHead>
                                    <TableHead className="w-24">Roles</TableHead>
                                    <TableHead className="w-24">Users</TableHead>
                                    <TableHead className="pr-6 text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {clients.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                                            No applications found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    clients.data.map((client) => (
                                        <TableRow key={client.id}>
                                            <TableCell className="pl-6">
                                                <div className="flex items-center gap-2 font-medium">
                                                    <span>{client.name}</span>
                                                    {client.revoked && (
                                                        <Badge variant="destructive" className="text-[10px]">
                                                            Revoked
                                                        </Badge>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <code className="font-mono text-xs">{client.id}</code>
                                            </TableCell>
                                            <TableCell>
                                                <Link href={clientRolesIndex(client.id).url} className="font-medium text-primary hover:underline">
                                                    {client.roles_count}
                                                </Link>
                                            </TableCell>
                                            <TableCell>
                                                <Link href={ssoUsersIndex().url} className="font-medium text-primary hover:underline">
                                                    {client.users_count}
                                                </Link>
                                            </TableCell>
                                            <TableCell className="pr-6 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => setDetailClient(client)} aria-label={`View details for ${client.name}`}>
                                                                <Search />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Application details</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => openEditDialog(client)} aria-label={`Edit ${client.name}`}>
                                                                <Pencil />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Edit application</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" asChild aria-label={`Manage roles for ${client.name}`}>
                                                                <Link href={clientRolesIndex(client.id).url}>
                                                                    <UserCog />
                                                                </Link>
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Manage roles ({client.roles_count})</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="ghost"
                                                                onClick={() => handleToggleRevoke(client)}
                                                                aria-label={client.revoked ? `Restore ${client.name}` : `Revoke ${client.name}`}
                                                            >
                                                                <Ban />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>{client.revoked ? 'Restore application' : 'Revoke application'}</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="ghost"
                                                                className="text-destructive hover:text-destructive"
                                                                onClick={() => handleDelete(client)}
                                                                aria-label={`Delete ${client.name}`}
                                                            >
                                                                <Trash2 />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Delete application</TooltipContent>
                                                    </Tooltip>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>

                    <CardFooter className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
                        <p className="text-sm text-muted-foreground">
                            Showing {clients.from} to {clients.to} of {clients.total} {clients.total === 1 ? 'entry' : 'entries'}
                        </p>

                        <div className="flex items-center gap-1">
                            <Button type="button" size="sm" variant="outline" disabled={clients.current_page <= 1} onClick={() => goToPage(clients.current_page - 1)}>
                                &laquo; Previous
                            </Button>

                            {pageNumbers.map((pageNumber) => (
                                <Button key={pageNumber} type="button" size="sm" variant={pageNumber === clients.current_page ? 'default' : 'outline'} onClick={() => goToPage(pageNumber)}>
                                    {pageNumber}
                                </Button>
                            ))}

                            <Button type="button" size="sm" variant="outline" disabled={clients.current_page >= clients.last_page} onClick={() => goToPage(clients.current_page + 1)}>
                                Next &raquo;
                            </Button>
                        </div>
                    </CardFooter>
                </Card>
            </div>

            <ApplicationFormModal open={formDialogOpen} client={editingClient} onClose={() => setFormDialogOpen(false)} />

            <ApplicationDetailModal client={detailClient} baseUrl={baseUrl} onClose={() => setDetailClient(null)} onRegenerateSecret={handleRegenerateSecret} />
        </>
    );
}
