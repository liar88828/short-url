import { useEffect, useRef, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { ListChecks, Lock, LockOpen, LogOut, Plus, Search, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { show as showUser } from '@/actions/App/Http/Controllers/SsoUserDetailController';
import { destroy, index, revokeTokens, toggleLock } from '@/actions/App/Http/Controllers/SsoUserManagementController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { PaginatedUsers, RoleOption, RoleOrGroupOption, SsoUserRow } from './types';
import { UserFormModal } from './user-form-modal';

type Props = {
    users: PaginatedUsers;
    filters: {
        search: string;
        per_page: number;
    };
    roles: RoleOption[];
    groups: RoleOrGroupOption[];
};

function formatCreatedAt(iso: string | null): string {
    if (!iso) {
        return '-';
    }

    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
        return '-';
    }

    return new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    }).format(date);
}

function buildPageNumbers(current: number, last: number): number[] {
    const start = Math.max(1, current - 2);
    const end = Math.min(last, current + 2);
    const pages: number[] = [];

    for (let page = start; page <= end; page += 1) {
        pages.push(page);
    }

    return pages;
}

export default function SsoUsersIndex({ users, filters, roles, groups }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<SsoUserRow | null>(null);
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
        const nextPerPage = Number.parseInt(value, 10);
        router.get(index().url, { search: search || undefined, per_page: nextPerPage }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const goToPage = (page: number) => {
        if (page < 1 || page > users.last_page || page === users.current_page) {
            return;
        }

        router.get(index().url, { search: search || undefined, per_page: filters.per_page, page }, { preserveState: true, preserveScroll: true });
    };

    const allVisibleSelected = users.data.length > 0 && users.data.every((u) => selectedIds.includes(u.id));

    const toggleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedIds(users.data.map((u) => u.id));
        } else {
            setSelectedIds([]);
        }
    };

    const toggleSelectRow = (id: number) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };

    const openCreateDialog = () => {
        setEditingUser(null);
        setDialogOpen(true);
    };

    const openEditDialog = (user: SsoUserRow) => {
        setEditingUser(user);
        setDialogOpen(true);
    };

    const handleToggleLock = (user: SsoUserRow) => {
        const action = user.is_locked ? 'unlock' : 'lock';

        if (!window.confirm(`Are you sure you want to ${action} "${user.name}"?`)) {
            return;
        }

        router.post(
            toggleLock(user.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success(user.is_locked ? 'User unlocked.' : 'User locked.'),
            },
        );
    };

    const handleRevokeTokens = (user: SsoUserRow) => {
        if (!window.confirm(`Revoke all active SSO tokens for "${user.name}"?`)) {
            return;
        }

        router.post(
            revokeTokens(user.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Active SSO sessions revoked.'),
            },
        );
    };

    const handleDelete = (user: SsoUserRow) => {
        if (!window.confirm(`Delete user "${user.name}" (${user.email})? This cannot be undone.`)) {
            return;
        }

        router.delete(destroy(user.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('User deleted.'),
        });
    };

    const pageNumbers = buildPageNumbers(users.current_page, users.last_page);

    return (
        <>
            <Head title="Users" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <Users className="size-6 text-primary" />
                            <h1 className="text-xl font-bold tracking-tight uppercase">Users</h1>
                        </div>
                        <p className="text-sm text-muted-foreground">Manage SSO user accounts, profile details, application registrations, and group memberships.</p>
                    </div>
                    <p className="text-xs text-muted-foreground">Home &gt; Users</p>
                </div>

                <Card>
                    <CardHeader className="flex flex-col gap-4 pb-4">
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
                                <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, username..." className="pl-9" />
                            </div>
                            <div className="flex justify-end">
                                <Button onClick={openCreateDialog}>
                                    <Plus data-icon="inline-start" />
                                    Add user
                                </Button>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    <TableHead className="w-10 pl-6">
                                        <Checkbox checked={allVisibleSelected} onCheckedChange={(checked) => toggleSelectAll(Boolean(checked))} aria-label="Select all users" />
                                    </TableHead>
                                    <TableHead className="w-12">#</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Work Email</TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Username</TableHead>
                                    <TableHead>Created</TableHead>
                                    <TableHead className="pr-6 text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                                            No users found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    users.data.map((user, idx) => (
                                        <TableRow key={user.id}>
                                            <TableCell className="pl-6">
                                                <Checkbox checked={selectedIds.includes(user.id)} onCheckedChange={() => toggleSelectRow(user.id)} aria-label={`Select ${user.name}`} />
                                            </TableCell>
                                            <TableCell className="font-mono text-xs text-muted-foreground">{users.from + idx}</TableCell>
                                            <TableCell className="font-medium">{user.email}</TableCell>
                                            <TableCell className="text-muted-foreground">{user.work_email ?? '-'}</TableCell>
                                            <TableCell>
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-2 font-medium">
                                                        <Link href={showUser(user.id).url} className="hover:text-primary hover:underline">
                                                            {user.name}
                                                        </Link>
                                                        {user.is_locked && (
                                                            <Badge variant="destructive" className="text-[10px]">
                                                                Locked
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    {(user.roles.length > 0 || user.groups.length > 0) && (
                                                        <div className="flex flex-wrap gap-1">
                                                            {user.roles.map((role) => (
                                                                <Badge key={`r-${role.id}`} variant="default" className="font-mono text-[10px]">
                                                                    {role.slug}
                                                                </Badge>
                                                            ))}
                                                            {user.groups.map((group) => (
                                                                <Badge key={`g-${group.id}`} variant="secondary" className="font-mono text-[10px]">
                                                                    {group.slug}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-mono text-sm">{user.username ?? '-'}</TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{formatCreatedAt(user.created_at)}</TableCell>
                                            <TableCell className="pr-6 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" asChild aria-label={`View ${user.name}`}>
                                                                <Link href={showUser(user.id).url}>
                                                                    <Search />
                                                                </Link>
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>User details &amp; logs</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => openEditDialog(user)} aria-label={`Edit ${user.name}`}>
                                                                <ListChecks />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Edit user, roles &amp; groups</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="ghost"
                                                                className="text-destructive hover:text-destructive"
                                                                onClick={() => handleToggleLock(user)}
                                                                aria-label={user.is_locked ? `Unlock ${user.name}` : `Lock ${user.name}`}
                                                            >
                                                                {user.is_locked ? <LockOpen /> : <Lock />}
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>{user.is_locked ? 'Unlock account' : 'Lock account'}</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => handleRevokeTokens(user)} aria-label={`Force logout ${user.name}`}>
                                                                <LogOut />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Revoke SSO sessions ({user.active_tokens_count} active)</TooltipContent>
                                                    </Tooltip>

                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="ghost"
                                                                className="text-destructive hover:text-destructive"
                                                                onClick={() => handleDelete(user)}
                                                                aria-label={`Delete ${user.name}`}
                                                            >
                                                                <Trash2 />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Delete user</TooltipContent>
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
                            Showing {users.from} to {users.to} of {users.total} {users.total === 1 ? 'entry' : 'entries'}
                        </p>

                        <div className="flex items-center gap-1">
                            <Button type="button" size="sm" variant="outline" disabled={users.current_page <= 1} onClick={() => goToPage(users.current_page - 1)}>
                                &laquo; Previous
                            </Button>

                            {pageNumbers.map((pageNumber) => (
                                <Button key={pageNumber} type="button" size="sm" variant={pageNumber === users.current_page ? 'default' : 'outline'} onClick={() => goToPage(pageNumber)}>
                                    {pageNumber}
                                </Button>
                            ))}

                            <Button type="button" size="sm" variant="outline" disabled={users.current_page >= users.last_page} onClick={() => goToPage(users.current_page + 1)}>
                                Next &raquo;
                            </Button>
                        </div>
                    </CardFooter>
                </Card>
            </div>

            <UserFormModal open={dialogOpen} onOpenChange={setDialogOpen} editingUser={editingUser} roles={roles} groups={groups} />
        </>
    );
}
