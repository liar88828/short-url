import { useEffect, useRef, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Pencil, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { index as clientsIndex } from '@/actions/App/Http/Controllers/SsoClientController';
import { destroy, index, store, update } from '@/actions/App/Http/Controllers/SsoClientRoleController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type ClientRoleRow = {
    id: number;
    uuid: string;
    name: string;
    slug: string;
    description: string | null;
    users_count: number;
};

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
    filters: {
        search: string;
        per_page: number;
    };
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

export default function SsoClientRoles({ client, roles, filters }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<ClientRoleRow | null>(null);
    const isInitialMount = useRef(true);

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

    const pageNumbers = buildPageNumbers(roles.current_page, roles.last_page);

    return (
        <>
            <Head title={`Manage Roles — ${client.name}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                        <Button type="button" size="icon" variant="outline" asChild>
                            <Link href={clientsIndex().url} aria-label="Back to Applications">
                                <ArrowLeft />
                            </Link>
                        </Button>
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

                <Card>
                    <CardHeader className="flex flex-col gap-4 pb-4">
                        <div className="flex justify-end">
                            <Button onClick={openCreateDialog}>
                                <Plus data-icon="inline-start" />
                                Add role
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
                                <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="pl-9" />
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    <TableHead className="pl-6">Name</TableHead>
                                    <TableHead>Id</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="pr-6 text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {roles.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">
                                            No roles found for this application.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    roles.data.map((role) => (
                                        <TableRow key={role.id}>
                                            <TableCell className="pl-6 font-medium">{role.name}</TableCell>
                                            <TableCell>
                                                <code className="font-mono text-xs">{role.uuid}</code>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">{role.description ?? '-'}</TableCell>
                                            <TableCell className="pr-6 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => openEditDialog(role)} aria-label={`Edit ${role.name}`}>
                                                                <Pencil />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Edit role</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="ghost"
                                                                className="text-destructive hover:text-destructive"
                                                                onClick={() => handleDelete(role)}
                                                                aria-label={`Delete ${role.name}`}
                                                            >
                                                                <Trash2 />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Delete role</TooltipContent>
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
                            Showing {roles.from} to {roles.to} of {roles.total} {roles.total === 1 ? 'entry' : 'entries'}
                        </p>

                        <div className="flex items-center gap-1">
                            <Button type="button" size="sm" variant="outline" disabled={roles.current_page <= 1} onClick={() => goToPage(roles.current_page - 1)}>
                                &laquo; Previous
                            </Button>

                            {pageNumbers.map((pageNumber) => (
                                <Button key={pageNumber} type="button" size="sm" variant={pageNumber === roles.current_page ? 'default' : 'outline'} onClick={() => goToPage(pageNumber)}>
                                    {pageNumber}
                                </Button>
                            ))}

                            <Button type="button" size="sm" variant="outline" disabled={roles.current_page >= roles.last_page} onClick={() => goToPage(roles.current_page + 1)}>
                                Next &raquo;
                            </Button>
                        </div>
                    </CardFooter>
                </Card>
            </div>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="uppercase">{editingRole ? 'Edit Role' : 'Add Role'}</DialogTitle>
                        <DialogDescription>{editingRole ? `Update role in ${client.name}.` : `Add a new role to ${client.name}.`}</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-2">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="client-role-name">
                                Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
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
                            <Input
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
                            <Input
                                id="client-role-description"
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                placeholder="Role description"
                                aria-invalid={Boolean(form.errors.description)}
                            />
                            <InputError message={form.errors.description} />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Spinner data-icon="inline-start" />}
                                Submit
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
