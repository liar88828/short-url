import { Head, Link, router, usePage } from '@inertiajs/react';
import { ListChecks, Lock, LockOpen, LogIn, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { show as showUser } from '@/actions/App/Http/Controllers/SsoUserDetailController';
import { destroy, impersonate, index, toggleLock } from '@/actions/App/Http/Controllers/SsoUserManagementController';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaPagination } from '@/components/evangelion/pagination';
import { EvaSelect, EvaSelectContent, EvaSelectGroup, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { playSfx } from '@/components/evangelion/sfx';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { EvaTooltip, EvaTooltipContent, EvaTooltipTrigger } from '@/components/evangelion/tooltip';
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

export default function SsoUsersIndex({ users, filters, roles, groups }: Props) {
    const { auth } = usePage().props;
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

        playSfx('select');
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
        playSfx('click');
        setEditingUser(null);
        setDialogOpen(true);
    };

    const openEditDialog = (user: SsoUserRow) => {
        playSfx('click');
        setEditingUser(user);
        setDialogOpen(true);
    };

    const handleToggleLock = (user: SsoUserRow) => {
        const action = user.is_locked ? 'unlock' : 'lock';

        if (!window.confirm(`Are you sure you want to ${action} "${user.name}"?`)) {
            return;
        }

        playSfx('alert');
        router.post(
            toggleLock(user.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success(user.is_locked ? 'User unlocked.' : 'User locked.'),
            },
        );
    };

    const handleImpersonate = (user: SsoUserRow) => {
        if (!window.confirm(`Login as "${user.name}" (${user.email})? Your current session will switch to this user.`)) {
            return;
        }

        playSfx('cut');
        router.post(
            impersonate(user.id).url,
            {},
            {
                onSuccess: () => toast.success(`Signed in as ${user.name}.`),
                onError: () => toast.error('Failed to switch user.'),
            },
        );
    };

    const handleDelete = (user: SsoUserRow) => {
        if (!window.confirm(`Delete user "${user.name}" (${user.email})? This cannot be undone.`)) {
            return;
        }

        playSfx('alert');
        router.delete(destroy(user.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('User deleted.'),
        });
    };

    return (
        <>
            <Head title="Users" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="IDENTITY DIRECTORY" labelJp="利用者管理" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                SSO USERS
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            Users
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Manage SSO user accounts, profile details, application registrations, and group memberships.
                        </p>
                    </div>
                </div>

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

                        <div className="relative w-full max-w-xs">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" style={{ color: 'var(--eu-muted)' }} />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search name, email, username..."
                                className="eu-input h-9 w-full pr-3 pl-9 text-xs"
                            />
                        </div>

                        <div className="flex justify-end">
                            <button type="button" className="eu-btn" data-variant="primary" onClick={openCreateDialog}>
                                <Plus className="size-3.5" />
                                Add user
                            </button>
                        </div>
                    </div>

                    <EvaTable>
                        <EvaTableHeader>
                            <EvaTableRow>
                                <EvaTableHead className="w-10 pl-6">
                                    <EvaCheckbox checked={allVisibleSelected} onCheckedChange={(checked) => toggleSelectAll(Boolean(checked))} aria-label="Select all users" />
                                </EvaTableHead>
                                <EvaTableHead className="w-12">#</EvaTableHead>
                                <EvaTableHead>Email</EvaTableHead>
                                <EvaTableHead>Work Email</EvaTableHead>
                                <EvaTableHead>Name</EvaTableHead>
                                <EvaTableHead>Username</EvaTableHead>
                                <EvaTableHead>Created</EvaTableHead>
                                <EvaTableHead className="pr-6 text-right">Action</EvaTableHead>
                            </EvaTableRow>
                        </EvaTableHeader>
                        <EvaTableBody>
                            {users.data.length === 0 ? (
                                <EvaTableRow>
                                    <EvaTableCell colSpan={8} className="py-10 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                        No users found.
                                    </EvaTableCell>
                                </EvaTableRow>
                            ) : (
                                users.data.map((user, idx) => (
                                    <EvaTableRow key={user.id}>
                                        <EvaTableCell className="pl-6">
                                            <EvaCheckbox checked={selectedIds.includes(user.id)} onCheckedChange={() => toggleSelectRow(user.id)} aria-label={`Select ${user.name}`} />
                                        </EvaTableCell>
                                        <EvaTableCell className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            {users.from + idx}
                                        </EvaTableCell>
                                        <EvaTableCell className="font-medium">{user.email}</EvaTableCell>
                                        <EvaTableCell style={{ color: 'var(--eu-muted)' }}>{user.work_email ?? '-'}</EvaTableCell>
                                        <EvaTableCell>
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2 font-medium">
                                                    <Link href={showUser(user.id).url} className="transition-colors hover:text-[var(--eu-accent)] hover:underline" style={{ color: 'var(--eu-ink)' }}>
                                                        {user.name}
                                                    </Link>
                                                    {user.is_locked && (
                                                        <span className="eu-badge" data-variant="emergency">
                                                            Locked
                                                        </span>
                                                    )}
                                                </div>
                                                {(user.roles.length > 0 || user.groups.length > 0) && (
                                                    <div className="flex flex-wrap gap-1">
                                                        {user.roles.map((role) => (
                                                            <span key={`r-${role.id}`} className="eu-badge" data-variant="blue">
                                                                {role.slug}
                                                            </span>
                                                        ))}
                                                        {user.groups.map((group) => (
                                                            <span key={`g-${group.id}`} className="eu-badge" data-variant="mint">
                                                                {group.slug}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </EvaTableCell>
                                        <EvaTableCell className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace' }}>
                                            {user.username ?? '-'}
                                        </EvaTableCell>
                                        <EvaTableCell className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                            {formatCreatedAt(user.created_at)}
                                        </EvaTableCell>
                                        <EvaTableCell className="pr-6 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <EvaTooltip>
                                                    <EvaTooltipTrigger asChild>
                                                        <EvaButton asChild size="icon" aria-label={`View ${user.name}`}>
                                                            <Link href={showUser(user.id).url}>
                                                                <Search className="size-3.5" />
                                                            </Link>
                                                        </EvaButton>
                                                    </EvaTooltipTrigger>
                                                    <EvaTooltipContent>User details &amp; logs</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger asChild>
                                                        <EvaButton size="icon" onClick={() => openEditDialog(user)} aria-label={`Edit ${user.name}`}>
                                                            <ListChecks className="size-3.5" />
                                                        </EvaButton>
                                                    </EvaTooltipTrigger>
                                                    <EvaTooltipContent>Edit user, roles &amp; groups</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger asChild>
                                                        <EvaButton
                                                            size="icon"
                                                            variant={user.is_locked ? 'nominal' : 'default'}
                                                            onClick={() => handleToggleLock(user)}
                                                            aria-label={user.is_locked ? `Unlock ${user.name}` : `Lock ${user.name}`}
                                                        >
                                                            {user.is_locked ? <LockOpen className="size-3.5" /> : <Lock className="size-3.5" />}
                                                        </EvaButton>
                                                    </EvaTooltipTrigger>
                                                    <EvaTooltipContent>{user.is_locked ? 'Unlock account' : 'Lock account'}</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger asChild>
                                                        <EvaButton
                                                            size="icon"
                                                            disabled={auth.user?.id === user.id || user.is_locked}
                                                            onClick={() => handleImpersonate(user)}
                                                            aria-label={`Login as ${user.name}`}
                                                        >
                                                            <LogIn className="size-3.5" />
                                                        </EvaButton>
                                                    </EvaTooltipTrigger>
                                                    <EvaTooltipContent>Login as {user.name}</EvaTooltipContent>
                                                </EvaTooltip>

                                                <EvaTooltip>
                                                    <EvaTooltipTrigger asChild>
                                                        <EvaButton size="icon" variant="emergency" sfx="alert" onClick={() => handleDelete(user)} aria-label={`Delete ${user.name}`}>
                                                            <Trash2 className="size-3.5" />
                                                        </EvaButton>
                                                    </EvaTooltipTrigger>
                                                    <EvaTooltipContent>Delete user</EvaTooltipContent>
                                                </EvaTooltip>
                                            </div>
                                        </EvaTableCell>
                                    </EvaTableRow>
                                ))
                            )}
                        </EvaTableBody>
                    </EvaTable>

                    <EvaPagination from={users.from} to={users.to} total={users.total} currentPage={users.current_page} lastPage={users.last_page} onPageChange={goToPage} />
                </div>
            </div>

            <UserFormModal open={dialogOpen} onOpenChange={setDialogOpen} editingUser={editingUser} roles={roles} groups={groups} />
        </>
    );
}
