import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Lock, LockOpen, Pencil, Plus, Trash2 } from 'lucide-react';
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
import InputError from '@/components/input-error';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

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

function buildPageNumbers(current: number, last: number): number[] {
    const start = Math.max(1, current - 2);
    const end = Math.min(last, current + 2);
    const pages: number[] = [];

    for (let page = start; page <= end; page += 1) {
        pages.push(page);
    }

    return pages;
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
        router.delete(destroySession({ user: user.id, sessionId }).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Session deleted.'),
        });
    };

    const handleDeleteAllSessions = () => {
        if (!window.confirm('Delete all active sessions and OAuth tokens for this user?')) {
            return;
        }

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

        router.delete(destroyGroupMembership({ user: user.id, group: membership.id }).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Group membership removed.'),
        });
    };

    const selectedAppForReg = applications.find((a) => a.id === regForm.data.oauth_client_id) ?? null;
    const logPageNumbers = buildPageNumbers(loginLogs.current_page, loginLogs.last_page);
    const remainingGroups = availableGroups.filter((g) => !groupMemberships.some((m) => m.id === g.id));

    return (
        <>
            <Head title={user.name} />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button type="button" variant="outline" size="sm" asChild>
                        <Link href={usersIndex().url}>
                            <ArrowLeft data-icon="inline-start" />
                            Back to Users
                        </Link>
                    </Button>
                    <p className="text-xs text-muted-foreground">
                        <Link href={usersIndex().url} className="hover:underline">
                            Users
                        </Link>{' '}
                        &gt; {user.name}
                    </p>
                </div>

                <Tabs defaultValue="overview" className="flex flex-col gap-6">
                    {/* Profile Header Banner Card */}
                    <Card className="overflow-hidden border-primary/20 bg-gradient-to-r from-primary/90 to-primary text-primary-foreground">
                        <CardContent className="flex flex-col gap-6 pt-6">
                            <div className="flex flex-wrap items-center gap-4">
                                <Avatar className="size-18 border-2 border-primary-foreground/30">
                                    {user.image_url && <AvatarImage src={user.image_url} alt={user.name} />}
                                    <AvatarFallback className="bg-background/20 text-lg font-bold text-primary-foreground">{userInitials(user.name)}</AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col gap-1.5">
                                    <h1 className="text-2xl font-bold tracking-tight">{user.name}</h1>
                                    <Badge variant={user.is_locked ? 'destructive' : 'secondary'} className="w-fit uppercase">
                                        {user.is_locked ? 'Locked' : 'Unlocked'}
                                    </Badge>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <TabsList className="bg-primary-foreground/15 text-primary-foreground">
                                    <TabsTrigger value="overview" className="data-[state=active]:bg-background data-[state=active]:text-foreground">
                                        Overview
                                    </TabsTrigger>
                                    <TabsTrigger value="registrations" className="data-[state=active]:bg-background data-[state=active]:text-foreground">
                                        Registrations ({registrations.length})
                                    </TabsTrigger>
                                    <TabsTrigger value="groups" className="data-[state=active]:bg-background data-[state=active]:text-foreground">
                                        Groups ({groupMemberships.length})
                                    </TabsTrigger>
                                </TabsList>

                                <div className="flex items-center gap-2">
                                    <Button type="button" size="sm" variant="destructive" onClick={handleLockToggle}>
                                        {user.is_locked ? <LockOpen data-icon="inline-start" /> : <Lock data-icon="inline-start" />}
                                        {user.is_locked ? 'Unlock account' : 'Lock account'}
                                    </Button>
                                    <Button type="button" size="sm" variant="secondary" onClick={openEditModal}>
                                        <Pencil data-icon="inline-start" />
                                        Edit user
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Tab 1: Overview */}
                    <TabsContent value="overview" className="mt-0">
                        <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
                            {/* Left Column: Flags + Info */}
                            <div className="flex flex-col gap-4">
                                <Card>
                                    <CardContent className="pt-5">
                                        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                                            <Checkbox checked={user.require_password_change} onCheckedChange={handleRequirePasswordChange} />
                                            <span>Require Password Change</span>
                                        </label>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="text-base">Info</CardTitle>
                                    </CardHeader>
                                    <CardContent className="flex flex-col gap-2.5 text-sm">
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
                                                {user.email_verified && <CheckCircle2 className="size-3.5 shrink-0 text-primary" />}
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
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Right Column: Sessions + Login Logs */}
                            <div className="flex flex-col gap-6">
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
                                        <CardTitle className="text-base">Sessions</CardTitle>
                                        <Button type="button" size="sm" variant="destructive" disabled={sessions.length === 0} onClick={handleDeleteAllSessions}>
                                            <Trash2 data-icon="inline-start" />
                                            Delete all sessions
                                        </Button>
                                    </CardHeader>
                                    <CardContent className="p-0">
                                        <Table>
                                            <TableHeader className="bg-muted/50">
                                                <TableRow>
                                                    <TableHead className="pl-6">Name</TableHead>
                                                    <TableHead>IP address</TableHead>
                                                    <TableHead>Last active</TableHead>
                                                    <TableHead className="pr-6 text-right">Action</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {sessions.length === 0 ? (
                                                    <TableRow>
                                                        <TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
                                                            No active sessions.
                                                        </TableCell>
                                                    </TableRow>
                                                ) : (
                                                    sessions.map((session) => (
                                                        <TableRow key={session.id}>
                                                            <TableCell className="pl-6 font-medium">{session.name}</TableCell>
                                                            <TableCell className="font-mono text-xs">{session.ip_address}</TableCell>
                                                            <TableCell className="text-xs text-muted-foreground">{formatDateTime(session.last_active)}</TableCell>
                                                            <TableCell className="pr-6 text-right">
                                                                <Button
                                                                    type="button"
                                                                    size="icon"
                                                                    variant="ghost"
                                                                    className="text-destructive hover:text-destructive"
                                                                    onClick={() => handleDeleteSession(session.id)}
                                                                    aria-label={`Terminate session ${session.name}`}
                                                                >
                                                                    <Trash2 />
                                                                </Button>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))
                                                )}
                                            </TableBody>
                                        </Table>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="flex flex-wrap items-center justify-between gap-4 pb-3 sm:flex-row">
                                        <CardTitle className="text-base">Login Logs</CardTitle>
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <span>Show</span>
                                            <Select value={String(logFilters.per_page)} onValueChange={handleLogPerPageChange}>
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
                                    </CardHeader>

                                    <CardContent className="p-0">
                                        <Table>
                                            <TableHeader className="bg-muted/50">
                                                <TableRow>
                                                    <TableHead className="pl-6">Application</TableHead>
                                                    <TableHead>Login time</TableHead>
                                                    <TableHead>IP address</TableHead>
                                                    <TableHead>Status</TableHead>
                                                    <TableHead className="pr-6">User agent</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {loginLogs.data.length === 0 ? (
                                                    <TableRow>
                                                        <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                                                            No login logs recorded yet.
                                                        </TableCell>
                                                    </TableRow>
                                                ) : (
                                                    loginLogs.data.map((log) => (
                                                        <TableRow key={log.id}>
                                                            <TableCell className="pl-6 font-medium">{log.application}</TableCell>
                                                            <TableCell className="text-xs text-muted-foreground">{formatDateTime(log.login_time)}</TableCell>
                                                            <TableCell className="font-mono text-xs">{log.ip_address}</TableCell>
                                                            <TableCell>
                                                                <Badge variant={log.status === 'SUCCESS' ? 'default' : 'destructive'}>{log.status}</Badge>
                                                            </TableCell>
                                                            <TableCell className="max-w-xs truncate pr-6 font-mono text-xs text-muted-foreground">{log.user_agent}</TableCell>
                                                        </TableRow>
                                                    ))
                                                )}
                                            </TableBody>
                                        </Table>
                                    </CardContent>

                                    <CardFooter className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
                                        <p className="text-sm text-muted-foreground">
                                            Showing {loginLogs.from} to {loginLogs.to} of {loginLogs.total} {loginLogs.total === 1 ? 'entry' : 'entries'}
                                        </p>

                                        <div className="flex items-center gap-1">
                                            <Button type="button" size="sm" variant="outline" disabled={loginLogs.current_page <= 1} onClick={() => goToLogPage(loginLogs.current_page - 1)}>
                                                &laquo; Previous
                                            </Button>

                                            {logPageNumbers.map((pageNumber) => (
                                                <Button
                                                    key={pageNumber}
                                                    type="button"
                                                    size="sm"
                                                    variant={pageNumber === loginLogs.current_page ? 'default' : 'outline'}
                                                    onClick={() => goToLogPage(pageNumber)}
                                                >
                                                    {pageNumber}
                                                </Button>
                                            ))}

                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={loginLogs.current_page >= loginLogs.last_page}
                                                onClick={() => goToLogPage(loginLogs.current_page + 1)}
                                            >
                                                Next &raquo;
                                            </Button>
                                        </div>
                                    </CardFooter>
                                </Card>
                            </div>
                        </div>
                    </TabsContent>

                    {/* Tab 2: Registrations */}
                    <TabsContent value="registrations" className="mt-0">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between gap-4">
                                <CardTitle className="text-base">Registrations</CardTitle>
                                <Button type="button" size="sm" onClick={openAddRegistration} disabled={applications.length === 0}>
                                    <Plus data-icon="inline-start" />
                                    Add registration
                                </Button>
                            </CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader className="bg-muted/50">
                                        <TableRow>
                                            <TableHead className="pl-6">Application</TableHead>
                                            <TableHead>Roles</TableHead>
                                            <TableHead>Registration Id</TableHead>
                                            <TableHead>Created</TableHead>
                                            <TableHead className="pr-6 text-right">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {registrations.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                                                    No application registrations yet.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            registrations.map((reg) => (
                                                <TableRow key={reg.id}>
                                                    <TableCell className="pl-6 font-medium">{reg.application_name}</TableCell>
                                                    <TableCell>{reg.roles.length === 0 ? <span className="text-xs text-muted-foreground">-</span> : reg.roles.map((r) => r.slug).join(', ')}</TableCell>
                                                    <TableCell>
                                                        <code className="font-mono text-xs">{reg.uuid}</code>
                                                    </TableCell>
                                                    <TableCell className="text-sm text-muted-foreground">{formatDateTime(reg.created_at)}</TableCell>
                                                    <TableCell className="pr-6 text-right">
                                                        <div className="flex items-center justify-end gap-1">
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Button
                                                                        type="button"
                                                                        size="icon"
                                                                        variant="ghost"
                                                                        onClick={() => openEditRegistration(reg)}
                                                                        aria-label={`Edit registration ${reg.application_name}`}
                                                                    >
                                                                        <Pencil />
                                                                    </Button>
                                                                </TooltipTrigger>
                                                                <TooltipContent>Edit roles</TooltipContent>
                                                            </Tooltip>
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Button
                                                                        type="button"
                                                                        size="icon"
                                                                        variant="ghost"
                                                                        className="text-destructive hover:text-destructive"
                                                                        onClick={() => handleDeleteRegistration(reg)}
                                                                        aria-label={`Delete registration ${reg.application_name}`}
                                                                    >
                                                                        <Trash2 />
                                                                    </Button>
                                                                </TooltipTrigger>
                                                                <TooltipContent>Remove registration</TooltipContent>
                                                            </Tooltip>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Tab 3: Groups */}
                    <TabsContent value="groups" className="mt-0">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between gap-4">
                                <CardTitle className="text-base">Groups</CardTitle>
                                <Button type="button" size="sm" onClick={openAddMembership} disabled={remainingGroups.length === 0}>
                                    <Plus data-icon="inline-start" />
                                    Add membership
                                </Button>
                            </CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader className="bg-muted/50">
                                        <TableRow>
                                            <TableHead className="pl-6">Group</TableHead>
                                            <TableHead>Member Id</TableHead>
                                            <TableHead>Created</TableHead>
                                            <TableHead className="pr-6 text-right">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {groupMemberships.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">
                                                    User is not a member of any group.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            groupMemberships.map((membership) => (
                                                <TableRow key={membership.id}>
                                                    <TableCell className="pl-6 font-medium">{membership.name}</TableCell>
                                                    <TableCell>
                                                        <code className="font-mono text-xs">{membership.member_id}</code>
                                                    </TableCell>
                                                    <TableCell className="text-sm text-muted-foreground">{formatDateTime(membership.created_at)}</TableCell>
                                                    <TableCell className="pr-6 text-right">
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="ghost"
                                                            className="text-destructive hover:text-destructive"
                                                            onClick={() => handleDeleteMembership(membership)}
                                                            aria-label={`Remove membership ${membership.name}`}
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>

            {/* Edit User Modal */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="uppercase">Edit User</DialogTitle>
                        <DialogDescription>Update profile details, credentials, and assigned SSO roles and groups.</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitEditUser} className="flex flex-col gap-4 pt-2">
                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-email">
                                Email <span className="text-destructive">*</span>
                            </Label>
                            <div className="flex flex-col gap-1">
                                <Input id="detail-edit-email" type="email" value={editForm.data.email} onChange={(e) => editForm.setData('email', e.target.value)} required />
                                <InputError message={editForm.errors.email} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-work-email">Work Email</Label>
                            <Input id="detail-edit-work-email" type="email" value={editForm.data.work_email} onChange={(e) => editForm.setData('work_email', e.target.value)} />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-username">Username</Label>
                            <Input id="detail-edit-username" value={editForm.data.username} onChange={(e) => editForm.setData('username', e.target.value)} className="font-mono" />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-mobile">Mobile phone</Label>
                            <Input id="detail-edit-mobile" type="tel" value={editForm.data.mobile_phone} onChange={(e) => editForm.setData('mobile_phone', e.target.value)} />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-password">Password</Label>
                            <Input
                                id="detail-edit-password"
                                type="password"
                                value={editForm.data.password}
                                onChange={(e) => editForm.setData('password', e.target.value)}
                                placeholder="Leave blank to keep current password"
                            />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-birthdate">Birthdate</Label>
                            <Input id="detail-edit-birthdate" type="date" value={editForm.data.birthdate} onChange={(e) => editForm.setData('birthdate', e.target.value)} />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-first-name">
                                First name <span className="text-destructive">*</span>
                            </Label>
                            <Input id="detail-edit-first-name" value={editForm.data.first_name} onChange={(e) => editForm.setData('first_name', e.target.value)} required />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-last-name">Last name</Label>
                            <Input id="detail-edit-last-name" value={editForm.data.last_name} onChange={(e) => editForm.setData('last_name', e.target.value)} />
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="detail-edit-image-url">Image URL</Label>
                            <Input id="detail-edit-image-url" type="url" value={editForm.data.image_url} onChange={(e) => editForm.setData('image_url', e.target.value)} />
                        </div>

                        <Separator />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="flex flex-col gap-2">
                                <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Roles</Label>
                                <div className="flex max-h-36 flex-col gap-2 overflow-y-auto rounded-md border p-2.5">
                                    {allRoles.map((role) => (
                                        <label key={role.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                            <Checkbox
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
                                <div className="flex max-h-36 flex-col gap-2 overflow-y-auto rounded-md border p-2.5">
                                    {availableGroups.map((group) => (
                                        <label key={group.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                            <Checkbox
                                                checked={editForm.data.group_ids.includes(group.id)}
                                                onCheckedChange={() => editForm.setData('group_ids', toggleId(editForm.data.group_ids, group.id))}
                                            />
                                            <span className="truncate">{group.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={editForm.processing}>
                                {editForm.processing && <Spinner data-icon="inline-start" />}
                                Submit
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Add / Edit Registration Modal */}
            <Dialog open={regDialogOpen} onOpenChange={setRegDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingReg ? `Edit Registration — ${editingReg.application_name}` : 'Add Registration'}</DialogTitle>
                        <DialogDescription>Select an SSO application and assign roles for {user.name}.</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitRegistration} className="flex flex-col gap-4 pt-2">
                        {!editingReg && (
                            <div className="flex flex-col gap-2">
                                <Label>Application</Label>
                                <Select value={regForm.data.oauth_client_id} onValueChange={(value) => regForm.setData({ oauth_client_id: value, role_ids: [] })}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Choose application..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {applications.map((app) => (
                                                <SelectItem key={app.id} value={app.id}>
                                                    {app.name}
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="flex flex-col gap-2">
                            <Label>Application Roles</Label>
                            {!selectedAppForReg || selectedAppForReg.roles.length === 0 ? (
                                <p className="text-xs text-muted-foreground">No roles configured for this application.</p>
                            ) : (
                                <div className="flex max-h-48 flex-col gap-2 overflow-y-auto rounded-md border p-3">
                                    {selectedAppForReg.roles.map((role) => (
                                        <label key={role.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                            <Checkbox checked={regForm.data.role_ids.includes(role.id)} onCheckedChange={() => regForm.setData('role_ids', toggleId(regForm.data.role_ids, role.id))} />
                                            <span>{role.name}</span>
                                        </label>
                                    ))}
                                </div>
                            )}
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setRegDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={regForm.processing || !regForm.data.oauth_client_id}>
                                {regForm.processing && <Spinner data-icon="inline-start" />}
                                Submit
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Add Group Membership Modal */}
            <Dialog open={membershipOpen} onOpenChange={setMembershipOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add Group Membership</DialogTitle>
                        <DialogDescription>Assign {user.name} to an SSO group.</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitMembership} className="flex flex-col gap-4 pt-2">
                        <div className="flex flex-col gap-2">
                            <Label>Group</Label>
                            <Select value={membershipForm.data.group_id} onValueChange={(value) => membershipForm.setData('group_id', value)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Choose group..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {remainingGroups.map((group) => (
                                            <SelectItem key={group.id} value={String(group.id)}>
                                                {group.name}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setMembershipOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={membershipForm.processing || !membershipForm.data.group_id}>
                                {membershipForm.processing && <Spinner data-icon="inline-start" />}
                                Add membership
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
