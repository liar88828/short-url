import { Head, router } from '@inertiajs/react';
import { Pencil, Plus, ShieldCheck, Trash2, UserCog, Users } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import SsoAccessControlController, { destroyGroup, destroyRole } from '@/actions/App/Http/Controllers/SsoAccessControlController';
import { playSfx } from '@/components/evangelion/sfx';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/evangelion/tabs';
import { EvaTable, EvaTableBody, EvaTableCell, EvaTableHead, EvaTableHeader, EvaTableRow } from '@/components/evangelion/table';
import { AssignUserAccessModal } from './assign-user-access-modal';
import { GroupFormModal } from './group-form-modal';
import { RoleFormModal } from './role-form-modal';
import type { GroupItem, RoleItem, UserAccessItem } from './types';

type Props = {
    roles: RoleItem[];
    groups: GroupItem[];
    users: UserAccessItem[];
};

export default function SsoAccessControlIndex({ roles, groups, users }: Props) {
    const [roleDialogOpen, setRoleDialogOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
    const [groupDialogOpen, setGroupDialogOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState<GroupItem | null>(null);
    const [assigningUser, setAssigningUser] = useState<UserAccessItem | null>(null);

    const openCreateRole = () => {
        playSfx('click');
        setEditingRole(null);
        setRoleDialogOpen(true);
    };

    const openEditRole = (role: RoleItem) => {
        playSfx('click');
        setEditingRole(role);
        setRoleDialogOpen(true);
    };

    const handleDeleteRole = (role: RoleItem) => {
        if (!window.confirm(`Delete role "${role.name}"?`)) {
            return;
        }

        playSfx('alert');
        router.delete(destroyRole(role.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Role deleted.'),
        });
    };

    const openCreateGroup = () => {
        playSfx('click');
        setEditingGroup(null);
        setGroupDialogOpen(true);
    };

    const openEditGroup = (group: GroupItem) => {
        playSfx('click');
        setEditingGroup(group);
        setGroupDialogOpen(true);
    };

    const handleDeleteGroup = (group: GroupItem) => {
        if (!window.confirm(`Delete group "${group.name}"?`)) {
            return;
        }

        playSfx('alert');
        router.delete(destroyGroup(group.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Group deleted.'),
        });
    };

    return (
        <>
            <Head title="Roles & Groups" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col gap-2 p-5" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-wrap items-center gap-2">
                        <EvaStatusPlate tone="ok" label="ACCESS CONTROL" labelJp="権限管理" live={false} />
                        <span className="eu-badge" data-variant="blue">
                            RBAC // CLAIMS
                        </span>
                    </div>
                    <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                        SSO Roles &amp; Groups
                    </h1>
                    <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                        Manage roles and groups returned by <code className="font-mono">/api/user</code> when clients request <code className="font-mono">UAUTH_SCOPES=&quot;roles groups&quot;</code>.
                    </p>
                </div>

                <Tabs defaultValue="users" onValueChange={() => playSfx('select')}>
                    <TabsList>
                        <TabsTab value="users" className="flex items-center gap-1.5">
                            <UserCog className="size-4" />
                            User Assignments ({users.length})
                        </TabsTab>
                        <TabsTab value="roles" className="flex items-center gap-1.5">
                            <ShieldCheck className="size-4" />
                            Roles ({roles.length})
                        </TabsTab>
                        <TabsTab value="groups" className="flex items-center gap-1.5">
                            <Users className="size-4" />
                            Groups ({groups.length})
                        </TabsTab>
                    </TabsList>

                    <TabsPanel value="users">
                        <div style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                            <div className="p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                <h2 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                    User Access Assignments
                                </h2>
                                <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                    Assign roles and groups to each user account.
                                </p>
                            </div>
                            <EvaTable>
                                <EvaTableHeader>
                                    <EvaTableRow>
                                        <EvaTableHead>User</EvaTableHead>
                                        <EvaTableHead>Roles</EvaTableHead>
                                        <EvaTableHead>Groups</EvaTableHead>
                                        <EvaTableHead className="text-right">Actions</EvaTableHead>
                                    </EvaTableRow>
                                </EvaTableHeader>
                                <EvaTableBody>
                                    {users.map((user) => (
                                        <EvaTableRow key={user.id}>
                                            <EvaTableCell>
                                                <div className="font-medium">{user.name}</div>
                                                <div className="text-xs" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>
                                                    {user.email}
                                                </div>
                                            </EvaTableCell>
                                            <EvaTableCell>
                                                <div className="flex flex-wrap gap-1">
                                                    {user.roles.length === 0 ? (
                                                        <span className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                            None
                                                        </span>
                                                    ) : (
                                                        user.roles.map((role) => (
                                                            <span key={role.id} className="eu-badge" data-variant="blue">
                                                                {role.slug}
                                                            </span>
                                                        ))
                                                    )}
                                                </div>
                                            </EvaTableCell>
                                            <EvaTableCell>
                                                <div className="flex flex-wrap gap-1">
                                                    {user.groups.length === 0 ? (
                                                        <span className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                                            None
                                                        </span>
                                                    ) : (
                                                        user.groups.map((group) => (
                                                            <span key={group.id} className="eu-badge" data-variant="mint">
                                                                {group.slug}
                                                            </span>
                                                        ))
                                                    )}
                                                </div>
                                            </EvaTableCell>
                                            <EvaTableCell className="text-right">
                                                <button
                                                    type="button"
                                                    className="eu-btn"
                                                    style={{ padding: '4px 10px', fontSize: '11px' }}
                                                    onClick={() => {
                                                        playSfx('click');
                                                        setAssigningUser(user);
                                                    }}
                                                >
                                                    <UserCog className="size-3.5" />
                                                    Assign
                                                </button>
                                            </EvaTableCell>
                                        </EvaTableRow>
                                    ))}
                                </EvaTableBody>
                            </EvaTable>
                        </div>
                    </TabsPanel>

                    <TabsPanel value="roles">
                        <div style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                            <div className="flex flex-row items-center justify-between gap-4 p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                <div>
                                    <h2 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                        Roles
                                    </h2>
                                    <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                        Role slugs are returned in the roles claim for tokens with the roles scope.
                                    </p>
                                </div>
                                <button type="button" className="eu-btn" data-variant="primary" onClick={openCreateRole}>
                                    <Plus className="size-3.5" />
                                    New Role
                                </button>
                            </div>
                            {roles.length === 0 ? (
                                <p className="py-8 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                    No roles created yet.
                                </p>
                            ) : (
                                <EvaTable>
                                    <EvaTableHeader>
                                        <EvaTableRow>
                                            <EvaTableHead>Name</EvaTableHead>
                                            <EvaTableHead>Slug</EvaTableHead>
                                            <EvaTableHead>Description</EvaTableHead>
                                            <EvaTableHead>Users</EvaTableHead>
                                            <EvaTableHead className="text-right">Actions</EvaTableHead>
                                        </EvaTableRow>
                                    </EvaTableHeader>
                                    <EvaTableBody>
                                        {roles.map((role) => (
                                            <EvaTableRow key={role.id}>
                                                <EvaTableCell className="font-medium">{role.name}</EvaTableCell>
                                                <EvaTableCell>
                                                    <span className="eu-badge" data-variant="blue">
                                                        {role.slug}
                                                    </span>
                                                </EvaTableCell>
                                                <EvaTableCell className="text-sm" style={{ color: 'var(--eu-muted)' }}>
                                                    {role.description ?? '—'}
                                                </EvaTableCell>
                                                <EvaTableCell style={{ fontFamily: 'var(--eva-mono), monospace' }}>{role.users_count}</EvaTableCell>
                                                <EvaTableCell className="text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            className="eu-btn"
                                                            style={{ padding: '4px 8px' }}
                                                            onClick={() => openEditRole(role)}
                                                            aria-label={`Edit role ${role.name}`}
                                                        >
                                                            <Pencil className="size-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="eu-btn"
                                                            data-variant="emergency"
                                                            style={{ padding: '4px 8px' }}
                                                            onClick={() => handleDeleteRole(role)}
                                                            aria-label={`Delete role ${role.name}`}
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </button>
                                                    </div>
                                                </EvaTableCell>
                                            </EvaTableRow>
                                        ))}
                                    </EvaTableBody>
                                </EvaTable>
                            )}
                        </div>
                    </TabsPanel>

                    <TabsPanel value="groups">
                        <div style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                            <div className="flex flex-row items-center justify-between gap-4 p-5" style={{ borderBottom: '1px solid var(--eu-border-soft)', background: 'var(--eu-surface-2)' }}>
                                <div>
                                    <h2 className="text-base font-bold tracking-wide uppercase" style={{ fontFamily: 'var(--eva-telop), sans-serif', color: 'var(--eu-accent)' }}>
                                        Groups
                                    </h2>
                                    <p className="text-xs" style={{ color: 'var(--eu-muted)' }}>
                                        Group slugs are returned in the groups claim for tokens with the groups scope.
                                    </p>
                                </div>
                                <button type="button" className="eu-btn" data-variant="primary" onClick={openCreateGroup}>
                                    <Plus className="size-3.5" />
                                    New Group
                                </button>
                            </div>
                            {groups.length === 0 ? (
                                <p className="py-8 text-center text-sm" style={{ color: 'var(--eu-muted)' }}>
                                    No groups created yet.
                                </p>
                            ) : (
                                <EvaTable>
                                    <EvaTableHeader>
                                        <EvaTableRow>
                                            <EvaTableHead>Name</EvaTableHead>
                                            <EvaTableHead>Slug</EvaTableHead>
                                            <EvaTableHead>Description</EvaTableHead>
                                            <EvaTableHead>Users</EvaTableHead>
                                            <EvaTableHead className="text-right">Actions</EvaTableHead>
                                        </EvaTableRow>
                                    </EvaTableHeader>
                                    <EvaTableBody>
                                        {groups.map((group) => (
                                            <EvaTableRow key={group.id}>
                                                <EvaTableCell className="font-medium">{group.name}</EvaTableCell>
                                                <EvaTableCell>
                                                    <span className="eu-badge" data-variant="mint">
                                                        {group.slug}
                                                    </span>
                                                </EvaTableCell>
                                                <EvaTableCell className="text-sm" style={{ color: 'var(--eu-muted)' }}>
                                                    {group.description ?? '—'}
                                                </EvaTableCell>
                                                <EvaTableCell style={{ fontFamily: 'var(--eva-mono), monospace' }}>{group.users_count}</EvaTableCell>
                                                <EvaTableCell className="text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            className="eu-btn"
                                                            style={{ padding: '4px 8px' }}
                                                            onClick={() => openEditGroup(group)}
                                                            aria-label={`Edit group ${group.name}`}
                                                        >
                                                            <Pencil className="size-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="eu-btn"
                                                            data-variant="emergency"
                                                            style={{ padding: '4px 8px' }}
                                                            onClick={() => handleDeleteGroup(group)}
                                                            aria-label={`Delete group ${group.name}`}
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </button>
                                                    </div>
                                                </EvaTableCell>
                                            </EvaTableRow>
                                        ))}
                                    </EvaTableBody>
                                </EvaTable>
                            )}
                        </div>
                    </TabsPanel>
                </Tabs>
            </div>

            <RoleFormModal open={roleDialogOpen} onOpenChange={setRoleDialogOpen} editingRole={editingRole} />

            <GroupFormModal open={groupDialogOpen} onOpenChange={setGroupDialogOpen} editingGroup={editingGroup} />

            <AssignUserAccessModal assigningUser={assigningUser} onClose={() => setAssigningUser(null)} roles={roles} groups={groups} />
        </>
    );
}

SsoAccessControlIndex.layout = {
    breadcrumbs: [
        { title: 'SSO', href: '#' },
        { title: 'Roles & Groups', href: SsoAccessControlController.index().url },
    ],
};
