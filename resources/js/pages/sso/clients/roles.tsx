import { useEffect, useRef, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Pencil, Plus, Search, ShieldCheck, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import SsoClientController, { index as clientsIndex } from '@/actions/App/Http/Controllers/SsoClientController';
import SsoClientRoleController, { destroy, index, store, update } from '@/actions/App/Http/Controllers/SsoClientRoleController';
import InputError from '@/components/input-error';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCard, EvaCardContent, EvaCardFooter, EvaCardHeader } from '@/components/evangelion/card';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import { EvaPagination } from '@/components/evangelion/pagination';
import { EvaSelect, EvaSelectContent, EvaSelectGroup, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { EvaTooltip, EvaTooltipContent, EvaTooltipTrigger } from '@/components/evangelion/tooltip';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { RoleUsersModal } from './role-users-modal';
import type { RoleUserItem, RoleWithUsers } from './role-users-modal';

type ClientRoleRow = RoleWithUsers;

type PaginatedRoles = {
    data: ClientRoleRow[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
};

type Props = {
    client: {
        id: string;
        name: string;
        description: string | null;
    };
    roles: PaginatedRoles;
    availableUsers?: RoleUserItem[];
    filters: {
        search: string;
        per_page: number;
    };
};

export default function SsoClientRoles({ client, roles, availableUsers = [], filters }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<ClientRoleRow | null>(null);
    const [usersRoleId, setUsersRoleId] = useState<number | null>(null);
    const isInitialMount = useRef(true);

    const activeUsersRole = usersRoleId !== null ? (roles.data.find((role) => role.id === usersRoleId) ?? null) : null;

    const form = useForm({
        name: '',
        slug: '',
        description: '',
    });

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;

            return;
        }

        const timer = window.setTimeout(() => {
            router.get(index(client.id).url, { search: search || undefined, per_page: filters.per_page }, { preserveState: true, preserveScroll: true, replace: true });
        }, 300);

        return () => window.clearTimeout(timer);
    }, [search, filters.per_page, client.id]);

    const handlePerPageChange = (value: string) => {
        router.get(index(client.id).url, { search: search || undefined, per_page: Number.parseInt(value, 10) }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const goToPage = (pageNumber: number) => {
        if (pageNumber < 1 || pageNumber > roles.last_page || pageNumber === roles.current_page) {
            return;
        }

        router.get(index(client.id).url, { search: search || undefined, per_page: filters.per_page, page: pageNumber }, { preserveState: true, preserveScroll: true });
    };

    const openCreateDialog = () => {
        setEditingRole(null);
        form.setData({ name: '', slug: '', description: '' });
        form.clearErrors();
        setDialogOpen(true);
    };

    const openEditDialog = (role: ClientRoleRow) => {
        setEditingRole(role);
        form.setData({
            name: role.name,
            slug: role.slug,
            description: role.description ?? '',
        });
        form.clearErrors();
        setDialogOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingRole) {
            form.patch(update({ ssoClient: client.id, role: editingRole.id }).url, {
                preserveScroll: true,
                onSuccess: () => {
                    setDialogOpen(false);
                    toast.success('Role updated.');
                },
            });

            return;
        }

        form.post(store(client.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                setDialogOpen(false);
                toast.success('Role created.');
            },
        });
    };

    const handleDelete = (role: ClientRoleRow) => {
        if (!window.confirm(`Delete role "${role.name}" from ${client.name}?`)) {
            return;
        }

        router.delete(destroy({ ssoClient: client.id, role: role.id }).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Role deleted.'),
        });
    };

    return (
        <>
            <Head title={`Manage Roles — ${client.name}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                        <EvaButton type="button" size="icon" variant="monolith" render={<Link href={clientsIndex().url} aria-label="Back to Applications" />}>
                            <ArrowLeft />
                        </EvaButton>
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="size-6 text-primary" />
                            <div>
                                <h1 className="text-xl font-bold tracking-tight uppercase">Manage Roles</h1>
                                <p className="text-xs text-muted-foreground">{client.name}</p>
                            </div>
                        </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        <Link href={clientsIndex().url} className="hover:underline">
                            Applications
                        </Link>{' '}
                        &gt; {client.name} &gt; Manage Roles
                    </p>
                </div>

                <EvaCard>
                    <EvaCardHeader className="flex flex-col gap-4 pb-4">
                        <div className="flex justify-end">
                            <EvaButton variant="primary" onClick={openCreateDialog}>
                                <Plus data-icon="inline-start" />
                                Add role
                            </EvaButton>
                        </div>

                        <Separator />

                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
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

                            <div className="relative w-full max-w-xs">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <EvaInput type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="pl-9" />
                            </div>
                        </div>
                    </EvaCardHeader>

                    <EvaCardContent className="p-0">
                        <EvaTable>
                            <EvaTableHeader className="bg-muted/50">
                                <EvaTableRow>
                                    <EvaTableHead className="pl-6">Name</EvaTableHead>
                                    <EvaTableHead>Id</EvaTableHead>
                                    <EvaTableHead>Description</EvaTableHead>
                                    <EvaTableHead>Users</EvaTableHead>
                                    <EvaTableHead className="pr-6 text-right">Action</EvaTableHead>
                                </EvaTableRow>
                            </EvaTableHeader>
                            <EvaTableBody>
                                {roles.data.length === 0 ? (
                                    <EvaTableRow>
                                        <EvaTableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                                            No roles found for this application.
                                        </EvaTableCell>
                                    </EvaTableRow>
                                ) : (
                                    roles.data.map((role) => (
                                        <EvaTableRow key={role.id}>
                                            <EvaTableCell className="pl-6 font-medium">{role.name}</EvaTableCell>
                                            <EvaTableCell>
                                                <code className="font-mono text-xs">{role.uuid}</code>
                                            </EvaTableCell>
                                            <EvaTableCell className="text-muted-foreground">{role.description ?? '-'}</EvaTableCell>
                                            <EvaTableCell>
                                                <EvaButton type="button" variant="monolith" size="sm" className="h-7 gap-1.5 px-2.5 text-xs" onClick={() => setUsersRoleId(role.id)}>
                                                    <Users className="size-3.5 text-primary" />
                                                    <span>
                                                        {role.users_count} {role.users_count === 1 ? 'user' : 'users'}
                                                    </span>
                                                </EvaButton>
                                            </EvaTableCell>
                                            <EvaTableCell className="pr-6 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <EvaTooltip>
                                                        <EvaTooltipTrigger
                                                            render={
                                                                <EvaButton type="button" size="icon" variant="monolith" onClick={() => openEditDialog(role)} aria-label={`Edit ${role.name}`}>
                                                                    <Pencil />
                                                                </EvaButton>
                                                            }
                                                        />
                                                        <EvaTooltipContent>Edit role</EvaTooltipContent>
                                                    </EvaTooltip>

                                                    <EvaTooltip>
                                                        <EvaTooltipTrigger
                                                            render={
                                                                <EvaButton type="button" size="icon" variant="emergency" onClick={() => handleDelete(role)} aria-label={`Delete ${role.name}`}>
                                                                    <Trash2 />
                                                                </EvaButton>
                                                            }
                                                        />
                                                        <EvaTooltipContent>Delete role</EvaTooltipContent>
                                                    </EvaTooltip>
                                                </div>
                                            </EvaTableCell>
                                        </EvaTableRow>
                                    ))
                                )}
                            </EvaTableBody>
                        </EvaTable>
                    </EvaCardContent>

                    <EvaCardFooter className="border-t pt-4">
                        <EvaPagination
                            from={roles.from}
                            to={roles.to}
                            total={roles.total}
                            currentPage={roles.current_page}
                            lastPage={roles.last_page}
                            onPageChange={goToPage}
                            itemLabel="entry"
                            pluralLabel="entries"
                        />
                    </EvaCardFooter>
                </EvaCard>
            </div>

            <EvaDialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <EvaDialogContent>
                    <EvaDialogHeader>
                        <EvaDialogTitle className="uppercase">{editingRole ? 'Edit Role' : 'Add Role'}</EvaDialogTitle>
                        <EvaDialogDescription>{editingRole ? `Update role in ${client.name}.` : `Add a new role to ${client.name}.`}</EvaDialogDescription>
                    </EvaDialogHeader>

                    <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-2">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="client-role-name">
                                Name <span className="text-destructive">*</span>
                            </Label>
                            <EvaInput
                                id="client-role-name"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                placeholder="e.g. kaprodi, superadmin, mahasiswa"
                                aria-invalid={Boolean(form.errors.name)}
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="client-role-slug">Slug (optional)</Label>
                            <EvaInput
                                id="client-role-slug"
                                value={form.data.slug}
                                onChange={(e) => form.setData('slug', e.target.value)}
                                placeholder="Auto-generated from name"
                                className="font-mono"
                                aria-invalid={Boolean(form.errors.slug)}
                            />
                            <InputError message={form.errors.slug} />
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="client-role-description">Description</Label>
                            <EvaInput
                                id="client-role-description"
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                placeholder="Role description"
                                aria-invalid={Boolean(form.errors.description)}
                            />
                            <InputError message={form.errors.description} />
                        </div>

                        <EvaDialogFooter>
                            <EvaButton type="button" variant="monolith" onClick={() => setDialogOpen(false)}>
                                Cancel
                            </EvaButton>
                            <EvaButton type="submit" variant="primary" disabled={form.processing}>
                                {form.processing && <Spinner data-icon="inline-start" />}
                                Submit
                            </EvaButton>
                        </EvaDialogFooter>
                    </form>
                </EvaDialogContent>
            </EvaDialog>

            <RoleUsersModal open={activeUsersRole !== null} clientId={client.id} clientName={client.name} role={activeUsersRole} availableUsers={availableUsers} onClose={() => setUsersRoleId(null)} />
        </>
    );
}

SsoClientRoles.layout = ({ client }: Props) => ({
    breadcrumbs: [
        { title: 'SSO Applications', href: SsoClientController.index().url },
        { title: 'Roles', href: SsoClientRoleController.index(client.id).url },
    ],
});
