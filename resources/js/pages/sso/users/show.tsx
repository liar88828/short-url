import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Lock, LockOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    destroyAllSessions,
    destroyGroupMembership,
    destroyRegistration,
    destroySession,
    show,
    storeGroupMembership,
    storeRegistration,
    toggleRequirePasswordChange,
    updateRegistration,
} from '@/actions/App/Http/Controllers/SsoUserDetailController';
import { index as usersIndex, toggleLock, update as updateUser } from '@/actions/App/Http/Controllers/SsoUserManagementController';
import { EvaBadge } from '@/components/evangelion/badge';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCard, EvaCardContent, EvaCardHeader, EvaCardTitle } from '@/components/evangelion/card';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import { EvaPagination } from '@/components/evangelion/pagination';
import { EvaSelect, EvaSelectContent, EvaSelectGroup, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { playSfx } from '@/components/evangelion/sfx';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/evangelion/tabs';
import { EvaTooltip, EvaTooltipContent, EvaTooltipTrigger } from '@/components/evangelion/tooltip';
import InputError from '@/components/input-error';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';

type RoleOption = {
    id: number;
    name: string;
    slug: string;
};

type GroupOption = {
    id: number;
    name: string;
    slug: string;
};

type ApplicationOption = {
    id: string;
    name: string;
    roles: RoleOption[];
};

type UserDetail = {
    id: number;
    uuid: string;
    name: string;
    first_name: string | null;
    last_name: string | null;
    email: string;
    email_verified: boolean;
    work_email: string | null;
    mobile_phone: string | null;
    birthdate: string | null;
    username: string | null;
    image_url: string | null;
    is_locked: boolean;
    require_password_change: boolean;
    created_at: string | null;
    last_login_at: string | null;
    role_ids: number[];
    group_ids: number[];
};

type SessionRow = {
    id: string;
    name: string;
    ip_address: string;
    last_active: string | null;
};

type LoginLogRow = {
    id: number;
    application: string;
    login_time: string | null;
    ip_address: string;
    status: string;
    user_agent: string;
};

type PaginatedLogs = {
    data: LoginLogRow[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
};

type RegistrationRow = {
    id: number;
    uuid: string;
    oauth_client_id: string;
    application_name: string;
    roles: RoleOption[];
    role_ids: number[];
    created_at: string | null;
};

type GroupMembershipRow = {
    id: number;
    name: string;
    slug: string;
    member_id: string;
    created_at: string | null;
};

type Props = {
    user: UserDetail;
    sessions: SessionRow[];
    loginLogs: PaginatedLogs;
    logFilters: {
        per_page: number;
    };
    registrations: RegistrationRow[];
    groupMemberships: GroupMembershipRow[];
    applications: ApplicationOption[];
    availableGroups: GroupOption[];
    allRoles: RoleOption[];
};

function formatDateTime(iso: string | null): string {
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

function userInitials(name: string): string {
    return (
        name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0]?.toUpperCase() ?? '')
            .join('') || 'U'
    );
}

export default function SsoUserShow({ user, sessions, loginLogs, logFilters, registrations, groupMemberships, applications, availableGroups, allRoles }: Props) {
    const [editOpen, setEditOpen] = useState(false);
    const [regDialogOpen, setRegDialogOpen] = useState(false);
    const [editingReg, setEditingReg] = useState<RegistrationRow | null>(null);
    const [membershipOpen, setMembershipOpen] = useState(false);

    const [fallbackFirst, ...fallbackRest] = user.name.trim().split(/\s+/);
    const editForm = useForm({
        email: user.email,
        work_email: user.work_email ?? '',
        username: user.username ?? '',
        mobile_phone: user.mobile_phone ?? '',
        password: '',
        birthdate: user.birthdate ?? '',
        first_name: user.first_name ?? fallbackFirst ?? '',
        last_name: user.last_name ?? fallbackRest.join(' '),
        image_url: user.image_url ?? '',
        is_locked: user.is_locked,
        role_ids: user.role_ids,
        group_ids: user.group_ids,
    });

    const regForm = useForm({
        oauth_client_id: '',
        role_ids: [] as number[],
    });

    const membershipForm = useForm({
        group_id: '',
    });

    const toggleId = (list: number[], id: number): number[] => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);

    const handleLockToggle = () => {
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
                onSuccess: () => toast.success(user.is_locked ? 'Account unlocked.' : 'Account locked.'),
            },
        );
    };

    const handleRequirePasswordChange = () => {
        router.post(
            toggleRequirePasswordChange(user.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Updated password change requirement.'),
            },
        );
    };

    const handleDeleteSession = (sessionId: string) => {
        playSfx('alert');
        router.delete(destroySession({ user: user.id, sessionId }).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Session deleted.'),
        });
    };

    const handleDeleteAllSessions = () => {
        if (!window.confirm('Delete all active sessions and OAuth tokens for this user?')) {
            return;
        }

        playSfx('alert');
        router.delete(destroyAllSessions(user.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('All sessions deleted.'),
        });
    };

    const handleLogPerPageChange = (value: string) => {
        router.get(show(user.id).url, { per_page: Number.parseInt(value, 10) }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const goToLogPage = (page: number) => {
        if (page < 1 || page > loginLogs.last_page || page === loginLogs.current_page) {
            return;
        }

        router.get(show(user.id).url, { per_page: logFilters.per_page, page }, { preserveState: true, preserveScroll: true });
    };

    const openEditModal = () => {
        const [fName, ...lRest] = user.name.trim().split(/\s+/);
        editForm.setData({
            email: user.email,
            work_email: user.work_email ?? '',
            username: user.username ?? '',
            mobile_phone: user.mobile_phone ?? '',
            password: '',
            birthdate: user.birthdate ?? '',
            first_name: user.first_name ?? fName ?? '',
            last_name: user.last_name ?? lRest.join(' '),
            image_url: user.image_url ?? '',
            is_locked: user.is_locked,
            role_ids: user.role_ids,
            group_ids: user.group_ids,
        });
        editForm.clearErrors();
        setEditOpen(true);
    };

    const submitEditUser = (e: React.FormEvent) => {
        e.preventDefault();
        editForm.patch(updateUser(user.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                setEditOpen(false);
                toast.success('User updated.');
            },
        });
    };

    const openAddRegistration = () => {
        const registeredIds = new Set(registrations.map((r) => r.oauth_client_id));
        const firstUnregistered = applications.find((a) => !registeredIds.has(a.id)) ?? applications[0];
        setEditingReg(null);
        regForm.setData({
            oauth_client_id: firstUnregistered?.id ?? '',
            role_ids: [],
        });
        regForm.clearErrors();
        setRegDialogOpen(true);
    };

    const openEditRegistration = (reg: RegistrationRow) => {
        setEditingReg(reg);
        regForm.setData({
            oauth_client_id: reg.oauth_client_id,
            role_ids: reg.role_ids,
        });
        regForm.clearErrors();
        setRegDialogOpen(true);
    };

    const submitRegistration = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingReg) {
            regForm.patch(updateRegistration({ user: user.id, registration: editingReg.id }).url, {
                preserveScroll: true,
                onSuccess: () => {
                    setRegDialogOpen(false);
                    toast.success('Registration roles updated.');
                },
            });

            return;
        }

        regForm.post(storeRegistration(user.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                setRegDialogOpen(false);
                toast.success('Registration added.');
            },
        });
    };

    const handleDeleteRegistration = (reg: RegistrationRow) => {
        if (!window.confirm(`Remove registration for "${reg.application_name}"?`)) {
            return;
        }

        playSfx('alert');
        router.delete(destroyRegistration({ user: user.id, registration: reg.id }).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Registration removed.'),
        });
    };

    const openAddMembership = () => {
        const memberGroupIds = new Set(groupMemberships.map((g) => g.id));
        const firstAvailable = availableGroups.find((g) => !memberGroupIds.has(g.id));
        membershipForm.setData({ group_id: firstAvailable ? String(firstAvailable.id) : '' });
        membershipForm.clearErrors();
        setMembershipOpen(true);
    };

    const submitMembership = (e: React.FormEvent) => {
        e.preventDefault();
        membershipForm.post(storeGroupMembership(user.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                setMembershipOpen(false);
                toast.success('Group membership added.');
            },
        });
    };

    const handleDeleteMembership = (membership: GroupMembershipRow) => {
        if (!window.confirm(`Remove membership from "${membership.name}"?`)) {
            return;
        }

        playSfx('alert');
        router.delete(destroyGroupMembership({ user: user.id, group: membership.id }).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Group membership removed.'),
        });
    };

    const selectedAppForReg = applications.find((a) => a.id === regForm.data.oauth_client_id) ?? null;
    const remainingGroups = availableGroups.filter((g) => !groupMemberships.some((m) => m.id === g.id));

    return (
        <>
            <Head title={user.name} />

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <EvaButton size="sm" asChild>
                        <Link href={usersIndex().url}>
                            <ArrowLeft className="size-3.5" />
                            Back to Users
                        </Link>
                    </EvaButton>
                    <p className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                        <Link href={usersIndex().url} className="hover:underline">
                            Users
                        </Link>{' '}
                        &gt; {user.name}
                    </p>
                </div>

                <Tabs defaultValue="overview" onValueChange={() => playSfx('select')} className="flex flex-col gap-6">
                    {/* Profile Header Banner Card */}
                    <EvaCard>
                        <EvaCardContent className="flex flex-col gap-5">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="flex flex-wrap items-center gap-4">
                                    <Avatar className="size-16 rounded-none border-[1.5px]" style={{ borderColor: 'var(--eu-accent)', background: 'var(--eu-surface-2)' }}>
                                        {user.image_url && <AvatarImage src={user.image_url} alt={user.name} />}
                                        <AvatarFallback
                                            className="rounded-none text-lg font-bold"
                                            style={{ background: 'var(--eu-surface-2)', color: 'var(--eu-accent)', fontFamily: 'var(--eva-mono), monospace' }}
                                        >
                                            {userInitials(user.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex flex-col gap-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <EvaStatusPlate
                                                tone={user.is_locked ? 'alert' : 'ok'}
                                                label={user.is_locked ? 'LOCKED' : 'ACTIVE'}
                                                labelJp={user.is_locked ? '凍結' : '正常'}
                                                live={false}
                                            />
                                            <EvaBadge variant="blue">OPERATOR</EvaBadge>
                                        </div>
                                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                                            {user.name}
                                        </h1>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <EvaButton size="sm" variant="emergency" sfx="alert" onClick={handleLockToggle}>
                                        {user.is_locked ? <LockOpen className="size-3.5" /> : <Lock className="size-3.5" />}
                                        {user.is_locked ? 'Unlock account' : 'Lock account'}
                                    </EvaButton>
                                    <EvaButton size="sm" variant="primary" onClick={openEditModal}>
                                        <Pencil className="size-3.5" />
                                        Edit user
                                    </EvaButton>
                                </div>
                            </div>

                            <TabsList>
                                <TabsTab value="overview">Overview</TabsTab>
                                <TabsTab value="registrations">Registrations ({registrations.length})</TabsTab>
                                <TabsTab value="groups">Groups ({groupMemberships.length})</TabsTab>
                            </TabsList>
                        </EvaCardContent>
                    </EvaCard>

                    {/* Tab 1: Overview */}
                    <TabsPanel value="overview">
                        <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
                            {/* Left Column: Flags + Info */}
                            <div className="flex flex-col gap-4">
                                <EvaCard>
                                    <EvaCardContent>
                                        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                                            <EvaCheckbox checked={user.require_password_change} onCheckedChange={handleRequirePasswordChange} />
                                            <span>Require Password Change</span>
                                        </label>
                                    </EvaCardContent>
                                </EvaCard>

                                <EvaCard>
                                    <EvaCardHeader>
                                        <EvaCardTitle>Info</EvaCardTitle>
                                    </EvaCardHeader>
                                    <EvaCardContent className="flex flex-col gap-2.5 text-sm">
                                        <div className="grid grid-cols-[110px_1fr] gap-2">
                                            <span className="font-medium text-muted-foreground">First Name</span>
                                            <span className="truncate">{user.first_name ?? '-'}</span>
                                        </div>
                                        <div className="grid grid-cols-[110px_1fr] gap-2">
                                            <span className="font-medium text-muted-foreground">Last Name</span>
                                            <span className="truncate">{user.last_name ?? '-'}</span>
                                        </div>
                                        <div className="grid grid-cols-[110px_1fr] items-center gap-2">
                                            <span className="font-medium text-muted-foreground">Email</span>
                                            <div className="flex items-center gap-1.5 truncate">
                                                {user.email_verified && <CheckCircle2 className="size-3.5 shrink-0" style={{ color: 'var(--eu-mint)' }} />}
                                                <span className="truncate">{user.email}</span>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-[110px_1fr] gap-2">
                                            <span className="font-medium text-muted-foreground">Work Email</span>
                                            <span className="truncate">{user.work_email ?? '-'}</span>
                                        </div>
                                        <div className="grid grid-cols-[110px_1fr] gap-2">
                                            <span className="font-medium text-muted-foreground">User Id</span>
                                            <code className="truncate font-mono text-xs">{user.uuid}</code>
                                        </div>
                                        <div className="grid grid-cols-[110px_1fr] gap-2">
                                            <span className="font-medium text-muted-foreground">Mobile Phone</span>
                                            <span>{user.mobile_phone ?? '-'}</span>
                                        </div>
                                        <div className="grid grid-cols-[110px_1fr] gap-2">
                                            <span className="font-medium text-muted-foreground">Birthdate</span>
                                            <span>{user.birthdate ?? '-'}</span>
                                        </div>
                                        <div className="grid grid-cols-[110px_1fr] gap-2">
                                            <span className="font-medium text-muted-foreground">Username</span>
                                            <span className="font-mono">{user.username ?? '-'}</span>
                                        </div>

                                        <Separator className="my-1" />

                                        <div className="grid grid-cols-[110px_1fr] gap-2">
                                            <span className="font-medium text-muted-foreground">Created</span>
                                            <span className="text-xs">{formatDateTime(user.created_at)}</span>
                                        </div>
                                        <div className="grid grid-cols-[110px_1fr] gap-2">
                                            <span className="font-medium text-muted-foreground">Last login</span>
                                            <span className="text-xs">{formatDateTime(user.last_login_at)}</span>
                                        </div>
                                    </EvaCardContent>
                                </EvaCard>
                            </div>

                            {/* Right Column: Sessions + Login Logs */}
                            <div className="flex flex-col gap-6">
                                <EvaCard>
                                    <EvaCardHeader className="flex flex-row items-center justify-between gap-4">
                                        <EvaCardTitle>Sessions</EvaCardTitle>
                                        <EvaButton size="sm" variant="emergency" sfx="alert" disabled={sessions.length === 0} onClick={handleDeleteAllSessions}>
                                            <Trash2 className="size-3.5" />
                                            Delete all sessions
                                        </EvaButton>
                                    </EvaCardHeader>
                                    <EvaCardContent className="p-0">
                                        <EvaTable>
                                            <EvaTableHeader>
                                                <EvaTableRow>
                                                    <EvaTableHead className="pl-6">Name</EvaTableHead>
                                                    <EvaTableHead>IP address</EvaTableHead>
                                                    <EvaTableHead>Last active</EvaTableHead>
                                                    <EvaTableHead className="pr-6 text-right">Action</EvaTableHead>
                                                </EvaTableRow>
                                            </EvaTableHeader>
                                            <EvaTableBody>
                                                {sessions.length === 0 ? (
                                                    <EvaTableRow>
                                                        <EvaTableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
                                                            No active sessions.
                                                        </EvaTableCell>
                                                    </EvaTableRow>
                                                ) : (
                                                    sessions.map((session) => (
                                                        <EvaTableRow key={session.id}>
                                                            <EvaTableCell className="pl-6 font-medium">{session.name}</EvaTableCell>
                                                            <EvaTableCell className="font-mono text-xs">{session.ip_address}</EvaTableCell>
                                                            <EvaTableCell className="text-xs text-muted-foreground">{formatDateTime(session.last_active)}</EvaTableCell>
                                                            <EvaTableCell className="pr-6 text-right">
                                                                <EvaButton
                                                                    size="icon"
                                                                    variant="emergency"
                                                                    sfx="alert"
                                                                    onClick={() => handleDeleteSession(session.id)}
                                                                    aria-label={`Terminate session ${session.name}`}
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </EvaButton>
                                                            </EvaTableCell>
                                                        </EvaTableRow>
                                                    ))
                                                )}
                                            </EvaTableBody>
                                        </EvaTable>
                                    </EvaCardContent>
                                </EvaCard>

                                <EvaCard>
                                    <EvaCardHeader className="flex flex-wrap items-center justify-between gap-4 sm:flex-row">
                                        <EvaCardTitle>Login Logs</EvaCardTitle>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <span>Show</span>
                                            <EvaSelect value={String(logFilters.per_page)} onValueChange={handleLogPerPageChange}>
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
                                    </EvaCardHeader>

                                    <EvaCardContent className="p-0">
                                        <EvaTable>
                                            <EvaTableHeader>
                                                <EvaTableRow>
                                                    <EvaTableHead className="pl-6">Application</EvaTableHead>
                                                    <EvaTableHead>Login time</EvaTableHead>
                                                    <EvaTableHead>IP address</EvaTableHead>
                                                    <EvaTableHead>Status</EvaTableHead>
                                                    <EvaTableHead className="pr-6">User agent</EvaTableHead>
                                                </EvaTableRow>
                                            </EvaTableHeader>
                                            <EvaTableBody>
                                                {loginLogs.data.length === 0 ? (
                                                    <EvaTableRow>
                                                        <EvaTableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                                                            No login logs recorded yet.
                                                        </EvaTableCell>
                                                    </EvaTableRow>
                                                ) : (
                                                    loginLogs.data.map((log) => (
                                                        <EvaTableRow key={log.id}>
                                                            <EvaTableCell className="pl-6 font-medium">{log.application}</EvaTableCell>
                                                            <EvaTableCell className="text-xs text-muted-foreground">{formatDateTime(log.login_time)}</EvaTableCell>
                                                            <EvaTableCell className="font-mono text-xs">{log.ip_address}</EvaTableCell>
                                                            <EvaTableCell>
                                                                <EvaBadge variant={log.status === 'SUCCESS' ? 'mint' : 'emergency'}>{log.status}</EvaBadge>
                                                            </EvaTableCell>
                                                            <EvaTableCell className="max-w-xs truncate pr-6 font-mono text-xs text-muted-foreground">{log.user_agent}</EvaTableCell>
                                                        </EvaTableRow>
                                                    ))
                                                )}
                                            </EvaTableBody>
                                        </EvaTable>
                                    </EvaCardContent>

                                    <EvaPagination
                                        from={loginLogs.from}
                                        to={loginLogs.to}
                                        total={loginLogs.total}
                                        currentPage={loginLogs.current_page}
                                        lastPage={loginLogs.last_page}
                                        onPageChange={goToLogPage}
                                    />
                                </EvaCard>
                            </div>
                        </div>
                    </TabsPanel>

                    {/* Tab 2: Registrations */}
                    <TabsPanel value="registrations">
                        <EvaCard>
                            <EvaCardHeader className="flex flex-row items-center justify-between gap-4">
                                <EvaCardTitle>Registrations</EvaCardTitle>
                                <EvaButton size="sm" variant="primary" onClick={openAddRegistration} disabled={applications.length === 0}>
                                    <Plus className="size-3.5" />
                                    Add registration
                                </EvaButton>
                            </EvaCardHeader>
                            <EvaCardContent className="p-0">
                                <EvaTable>
                                    <EvaTableHeader>
                                        <EvaTableRow>
                                            <EvaTableHead className="pl-6">Application</EvaTableHead>
                                            <EvaTableHead>Roles</EvaTableHead>
                                            <EvaTableHead>Registration Id</EvaTableHead>
                                            <EvaTableHead>Created</EvaTableHead>
                                            <EvaTableHead className="pr-6 text-right">Action</EvaTableHead>
                                        </EvaTableRow>
                                    </EvaTableHeader>
                                    <EvaTableBody>
                                        {registrations.length === 0 ? (
                                            <EvaTableRow>
                                                <EvaTableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                                                    No application registrations yet.
                                                </EvaTableCell>
                                            </EvaTableRow>
                                        ) : (
                                            registrations.map((reg) => (
                                                <EvaTableRow key={reg.id}>
                                                    <EvaTableCell className="pl-6 font-medium">{reg.application_name}</EvaTableCell>
                                                    <EvaTableCell>
                                                        {reg.roles.length === 0 ? (
                                                            <span className="text-xs text-muted-foreground">-</span>
                                                        ) : (
                                                            <div className="flex flex-wrap gap-1">
                                                                {reg.roles.map((r) => (
                                                                    <EvaBadge key={r.id} variant="blue">
                                                                        {r.slug}
                                                                    </EvaBadge>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </EvaTableCell>
                                                    <EvaTableCell>
                                                        <code className="font-mono text-xs">{reg.uuid}</code>
                                                    </EvaTableCell>
                                                    <EvaTableCell className="text-sm text-muted-foreground">{formatDateTime(reg.created_at)}</EvaTableCell>
                                                    <EvaTableCell className="pr-6 text-right">
                                                        <div className="flex items-center justify-end gap-1.5">
                                                            <EvaTooltip>
                                                                <EvaTooltipTrigger asChild>
                                                                    <EvaButton size="icon" onClick={() => openEditRegistration(reg)} aria-label={`Edit registration ${reg.application_name}`}>
                                                                        <Pencil className="size-3.5" />
                                                                    </EvaButton>
                                                                </EvaTooltipTrigger>
                                                                <EvaTooltipContent>Edit roles</EvaTooltipContent>
                                                            </EvaTooltip>
                                                            <EvaTooltip>
                                                                <EvaTooltipTrigger asChild>
                                                                    <EvaButton
                                                                        size="icon"
                                                                        variant="emergency"
                                                                        sfx="alert"
                                                                        onClick={() => handleDeleteRegistration(reg)}
                                                                        aria-label={`Delete registration ${reg.application_name}`}
                                                                    >
                                                                        <Trash2 className="size-3.5" />
                                                                    </EvaButton>
                                                                </EvaTooltipTrigger>
                                                                <EvaTooltipContent>Remove registration</EvaTooltipContent>
                                                            </EvaTooltip>
                                                        </div>
                                                    </EvaTableCell>
                                                </EvaTableRow>
                                            ))
                                        )}
                                    </EvaTableBody>
                                </EvaTable>
                            </EvaCardContent>
                        </EvaCard>
                    </TabsPanel>

                    {/* Tab 3: Groups */}
                    <TabsPanel value="groups">
                        <EvaCard>
                            <EvaCardHeader className="flex flex-row items-center justify-between gap-4">
                                <EvaCardTitle>Groups</EvaCardTitle>
                                <EvaButton size="sm" variant="primary" onClick={openAddMembership} disabled={remainingGroups.length === 0}>
                                    <Plus className="size-3.5" />
                                    Add membership
                                </EvaButton>
                            </EvaCardHeader>
                            <EvaCardContent className="p-0">
                                <EvaTable>
                                    <EvaTableHeader>
                                        <EvaTableRow>
                                            <EvaTableHead className="pl-6">Group</EvaTableHead>
                                            <EvaTableHead>Member Id</EvaTableHead>
                                            <EvaTableHead>Created</EvaTableHead>
                                            <EvaTableHead className="pr-6 text-right">Action</EvaTableHead>
                                        </EvaTableRow>
                                    </EvaTableHeader>
                                    <EvaTableBody>
                                        {groupMemberships.length === 0 ? (
                                            <EvaTableRow>
                                                <EvaTableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">
                                                    User is not a member of any group.
                                                </EvaTableCell>
                                            </EvaTableRow>
                                        ) : (
                                            groupMemberships.map((membership) => (
                                                <EvaTableRow key={membership.id}>
                                                    <EvaTableCell className="pl-6 font-medium">{membership.name}</EvaTableCell>
                                                    <EvaTableCell>
                                                        <code className="font-mono text-xs">{membership.member_id}</code>
                                                    </EvaTableCell>
                                                    <EvaTableCell className="text-sm text-muted-foreground">{formatDateTime(membership.created_at)}</EvaTableCell>
                                                    <EvaTableCell className="pr-6 text-right">
                                                        <EvaButton
                                                            size="icon"
                                                            variant="emergency"
                                                            sfx="alert"
                                                            onClick={() => handleDeleteMembership(membership)}
                                                            aria-label={`Remove membership ${membership.name}`}
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </EvaButton>
                                                    </EvaTableCell>
                                                </EvaTableRow>
                                            ))
                                        )}
                                    </EvaTableBody>
                                </EvaTable>
                            </EvaCardContent>
                        </EvaCard>
                    </TabsPanel>
                </Tabs>
            </div>

            {/* Edit User Modal */}
            <EvaDialog open={editOpen} onOpenChange={setEditOpen}>
                <EvaDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <EvaDialogHeader>
                        <EvaDialogTitle>Edit User</EvaDialogTitle>
                        <EvaDialogDescription>Update profile details, credentials, and assigned SSO roles and groups.</EvaDialogDescription>
                    </EvaDialogHeader>

                    <form onSubmit={submitEditUser} className="flex flex-col gap-4 pt-2">
                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-email">
                                Email <span className="text-destructive">*</span>
                            </Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput id="detail-edit-email" type="email" value={editForm.data.email} onChange={(e) => editForm.setData('email', e.target.value)} required />
                                <InputError message={editForm.errors.email} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-work-email">Work Email</Label>
                            <EvaInput id="detail-edit-work-email" type="email" value={editForm.data.work_email} onChange={(e) => editForm.setData('work_email', e.target.value)} />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-username">Username</Label>
                            <EvaInput id="detail-edit-username" value={editForm.data.username} onChange={(e) => editForm.setData('username', e.target.value)} className="font-mono" />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-mobile">Mobile phone</Label>
                            <EvaInput id="detail-edit-mobile" type="tel" value={editForm.data.mobile_phone} onChange={(e) => editForm.setData('mobile_phone', e.target.value)} />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-password">Password</Label>
                            <EvaInput
                                id="detail-edit-password"
                                type="password"
                                value={editForm.data.password}
                                onChange={(e) => editForm.setData('password', e.target.value)}
                                placeholder="Leave blank to keep current password"
                            />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-birthdate">Birthdate</Label>
                            <EvaInput id="detail-edit-birthdate" type="date" value={editForm.data.birthdate} onChange={(e) => editForm.setData('birthdate', e.target.value)} />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-first-name">
                                First name <span className="text-destructive">*</span>
                            </Label>
                            <EvaInput id="detail-edit-first-name" value={editForm.data.first_name} onChange={(e) => editForm.setData('first_name', e.target.value)} required />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-last-name">Last name</Label>
                            <EvaInput id="detail-edit-last-name" value={editForm.data.last_name} onChange={(e) => editForm.setData('last_name', e.target.value)} />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-image-url">Image URL</Label>
                            <EvaInput id="detail-edit-image-url" type="url" value={editForm.data.image_url} onChange={(e) => editForm.setData('image_url', e.target.value)} />
                        </div>

                        <Separator />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="flex flex-col gap-2">
                                <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Roles</Label>
                                <div className="flex max-h-36 flex-col gap-2 overflow-y-auto border border-[var(--eu-border-soft)] bg-[var(--eu-surface-2)] p-2.5">
                                    {allRoles.map((role) => (
                                        <label key={role.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                            <EvaCheckbox
                                                checked={editForm.data.role_ids.includes(role.id)}
                                                onCheckedChange={() => editForm.setData('role_ids', toggleId(editForm.data.role_ids, role.id))}
                                            />
                                            <span className="truncate">{role.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="flex flex-col gap-2">
                                <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Groups</Label>
                                <div className="flex max-h-36 flex-col gap-2 overflow-y-auto border border-[var(--eu-border-soft)] bg-[var(--eu-surface-2)] p-2.5">
                                    {availableGroups.map((group) => (
                                        <label key={group.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                            <EvaCheckbox
                                                checked={editForm.data.group_ids.includes(group.id)}
                                                onCheckedChange={() => editForm.setData('group_ids', toggleId(editForm.data.group_ids, group.id))}
                                            />
                                            <span className="truncate">{group.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <EvaDialogFooter>
                            <EvaButton onClick={() => setEditOpen(false)}>Cancel</EvaButton>
                            <EvaButton type="submit" variant="primary" sfx="confirm" disabled={editForm.processing}>
                                {editForm.processing && <Spinner data-icon="inline-start" />}
                                Submit
                            </EvaButton>
                        </EvaDialogFooter>
                    </form>
                </EvaDialogContent>
            </EvaDialog>

            {/* Add / Edit Registration Modal */}
            <EvaDialog open={regDialogOpen} onOpenChange={setRegDialogOpen}>
                <EvaDialogContent>
                    <EvaDialogHeader>
                        <EvaDialogTitle>{editingReg ? `Edit Registration — ${editingReg.application_name}` : 'Add Registration'}</EvaDialogTitle>
                        <EvaDialogDescription>Select an SSO application and assign roles for {user.name}.</EvaDialogDescription>
                    </EvaDialogHeader>

                    <form onSubmit={submitRegistration} className="flex flex-col gap-4 pt-2">
                        {!editingReg && (
                            <div className="flex flex-col gap-2">
                                <Label>Application</Label>
                                <EvaSelect value={regForm.data.oauth_client_id} onValueChange={(value) => regForm.setData({ oauth_client_id: value, role_ids: [] })}>
                                    <EvaSelectTrigger>
                                        <EvaSelectValue placeholder="Choose application..." />
                                    </EvaSelectTrigger>
                                    <EvaSelectContent>
                                        <EvaSelectGroup>
                                            {applications.map((app) => (
                                                <EvaSelectItem key={app.id} value={app.id}>
                                                    {app.name}
                                                </EvaSelectItem>
                                            ))}
                                        </EvaSelectGroup>
                                    </EvaSelectContent>
                                </EvaSelect>
                            </div>
                        )}

                        <div className="flex flex-col gap-2">
                            <Label>Application Roles</Label>
                            {!selectedAppForReg || selectedAppForReg.roles.length === 0 ? (
                                <p className="text-xs text-muted-foreground">No roles configured for this application.</p>
                            ) : (
                                <div className="flex max-h-48 flex-col gap-2 overflow-y-auto border border-[var(--eu-border-soft)] bg-[var(--eu-surface-2)] p-3">
                                    {selectedAppForReg.roles.map((role) => (
                                        <label key={role.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                            <EvaCheckbox
                                                checked={regForm.data.role_ids.includes(role.id)}
                                                onCheckedChange={() => regForm.setData('role_ids', toggleId(regForm.data.role_ids, role.id))}
                                            />
                                            <span>{role.name}</span>
                                        </label>
                                    ))}
                                </div>
                            )}
                        </div>

                        <EvaDialogFooter>
                            <EvaButton onClick={() => setRegDialogOpen(false)}>Cancel</EvaButton>
                            <EvaButton type="submit" variant="primary" sfx="confirm" disabled={regForm.processing || !regForm.data.oauth_client_id}>
                                {regForm.processing && <Spinner data-icon="inline-start" />}
                                Submit
                            </EvaButton>
                        </EvaDialogFooter>
                    </form>
                </EvaDialogContent>
            </EvaDialog>

            {/* Add Group Membership Modal */}
            <EvaDialog open={membershipOpen} onOpenChange={setMembershipOpen}>
                <EvaDialogContent>
                    <EvaDialogHeader>
                        <EvaDialogTitle>Add Group Membership</EvaDialogTitle>
                        <EvaDialogDescription>Assign {user.name} to an SSO group.</EvaDialogDescription>
                    </EvaDialogHeader>

                    <form onSubmit={submitMembership} className="flex flex-col gap-4 pt-2">
                        <div className="flex flex-col gap-2">
                            <Label>Group</Label>
                            <EvaSelect value={membershipForm.data.group_id} onValueChange={(value) => membershipForm.setData('group_id', value)}>
                                <EvaSelectTrigger>
                                    <EvaSelectValue placeholder="Choose group..." />
                                </EvaSelectTrigger>
                                <EvaSelectContent>
                                    <EvaSelectGroup>
                                        {remainingGroups.map((group) => (
                                            <EvaSelectItem key={group.id} value={String(group.id)}>
                                                {group.name}
                                            </EvaSelectItem>
                                        ))}
                                    </EvaSelectGroup>
                                </EvaSelectContent>
                            </EvaSelect>
                        </div>

                        <EvaDialogFooter>
                            <EvaButton onClick={() => setMembershipOpen(false)}>Cancel</EvaButton>
                            <EvaButton type="submit" variant="primary" sfx="confirm" disabled={membershipForm.processing || !membershipForm.data.group_id}>
                                {membershipForm.processing && <Spinner data-icon="inline-start" />}
                                Add membership
                            </EvaButton>
                        </EvaDialogFooter>
                    </form>
                </EvaDialogContent>
            </EvaDialog>
        </>
    );
}
