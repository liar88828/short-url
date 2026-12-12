import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Pencil, Plus, ShieldCheck, Trash2, UserCog, Users } from 'lucide-react';
import { toast } from 'sonner';
import { destroyGroup, destroyRole } from '@/actions/App/Http/Controllers/SsoAccessControlController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
        setEditingRole(null);
        setRoleDialogOpen(true);
    };

    const openEditRole = (role: RoleItem) => {
        setEditingRole(role);
        setRoleDialogOpen(true);
    };

    const handleDeleteRole = (role: RoleItem) => {
        if (!window.confirm(`Delete role "${role.name}"?`)) {
            return;
        }

        router.delete(destroyRole(role.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Role deleted.'),
        });
    };

    const openCreateGroup = () => {
        setEditingGroup(null);
        setGroupDialogOpen(true);
    };

    const openEditGroup = (group: GroupItem) => {
        setEditingGroup(group);
        setGroupDialogOpen(true);
    };

    const handleDeleteGroup = (group: GroupItem) => {
        if (!window.confirm(`Delete group "${group.name}"?`)) {
            return;
        }

        router.delete(destroyGroup(group.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Group deleted.'),
        });
    };

    return (
        <>
            <Head title="Roles & Groups" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                        <ShieldCheck className="h-6 w-6 text-primary" />
                        SSO Roles &amp; Groups
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Manage roles and groups returned by <code className="font-mono">/api/user</code> when clients request <code className="font-mono">UAUTH_SCOPES=&quot;roles groups&quot;</code>.
                    </p>
                </div>

                <Tabs defaultValue="users" className="w-full">
                    <TabsList>
                        <TabsTrigger value="users" className="gap-1.5">
                            <UserCog className="h-4 w-4" />
                            User Assignments ({users.length})
                        </TabsTrigger>
                        <TabsTrigger value="roles" className="gap-1.5">
                            <ShieldCheck className="h-4 w-4" />
                            Roles ({roles.length})
                        </TabsTrigger>
                        <TabsTrigger value="groups" className="gap-1.5">
                            <Users className="h-4 w-4" />
                            Groups ({groups.length})
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="users" className="mt-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>User Access Assignments</CardTitle>
                                <CardDescription>Assign roles and groups to each user account.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>User</TableHead>
                                            <TableHead>Roles</TableHead>
                                            <TableHead>Groups</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {users.map((user) => (
                                            <TableRow key={user.id}>
                                                <TableCell>
                                                    <div className="font-medium">{user.name}</div>
                                                    <div className="text-xs text-muted-foreground">{user.email}</div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-wrap gap-1">
                                                        {user.roles.length === 0 ? (
                                                            <span className="text-xs text-muted-foreground">None</span>
                                                        ) : (
                                                            user.roles.map((role) => (
                                                                <Badge key={role.id} variant="default" className="font-mono text-xs">
                                                                    {role.slug}
                                                                </Badge>
                                                            ))
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-wrap gap-1">
                                                        {user.groups.length === 0 ? (
                                                            <span className="text-xs text-muted-foreground">None</span>
                                                        ) : (
                                                            user.groups.map((group) => (
                                                                <Badge key={group.id} variant="secondary" className="font-mono text-xs">
                                                                    {group.slug}
                                                                </Badge>
                                                            ))
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button type="button" size="sm" variant="outline" onClick={() => setAssigningUser(user)}>
                                                        <UserCog data-icon="inline-start" />
                                                        Assign
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="roles" className="mt-4">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between gap-4">
                                <div>
                                    <CardTitle>Roles</CardTitle>
                                    <CardDescription>Role slugs are returned in the roles claim for tokens with the roles scope.</CardDescription>
                                </div>
                                <Button size="sm" onClick={openCreateRole}>
                                    <Plus data-icon="inline-start" />
                                    New Role
                                </Button>
                            </CardHeader>
                            <CardContent>
                                {roles.length === 0 ? (
                                    <p className="py-8 text-center text-sm text-muted-foreground">No roles created yet.</p>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Name</TableHead>
                                                <TableHead>Slug</TableHead>
                                                <TableHead>Description</TableHead>
                                                <TableHead>Users</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {roles.map((role) => (
                                                <TableRow key={role.id}>
                                                    <TableCell className="font-medium">{role.name}</TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="font-mono text-xs">
                                                            {role.slug}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-sm text-muted-foreground">{role.description ?? '—'}</TableCell>
                                                    <TableCell>{role.users_count}</TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex items-center justify-end gap-1">
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => openEditRole(role)}>
                                                                <Pencil className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="ghost"
                                                                className="text-destructive hover:text-destructive"
                                                                onClick={() => handleDeleteRole(role)}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="groups" className="mt-4">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between gap-4">
                                <div>
                                    <CardTitle>Groups</CardTitle>
                                    <CardDescription>Group slugs are returned in the groups claim for tokens with the groups scope.</CardDescription>
                                </div>
                                <Button size="sm" onClick={openCreateGroup}>
                                    <Plus data-icon="inline-start" />
                                    New Group
                                </Button>
                            </CardHeader>
                            <CardContent>
                                {groups.length === 0 ? (
                                    <p className="py-8 text-center text-sm text-muted-foreground">No groups created yet.</p>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Name</TableHead>
                                                <TableHead>Slug</TableHead>
                                                <TableHead>Description</TableHead>
                                                <TableHead>Users</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {groups.map((group) => (
                                                <TableRow key={group.id}>
                                                    <TableCell className="font-medium">{group.name}</TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="font-mono text-xs">
                                                            {group.slug}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-sm text-muted-foreground">{group.description ?? '—'}</TableCell>
                                                    <TableCell>{group.users_count}</TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex items-center justify-end gap-1">
                                                            <Button type="button" size="icon" variant="ghost" onClick={() => openEditGroup(group)}>
                                                                <Pencil className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="ghost"
                                                                className="text-destructive hover:text-destructive"
                                                                onClick={() => handleDeleteGroup(group)}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>

            <RoleFormModal open={roleDialogOpen} onOpenChange={setRoleDialogOpen} editingRole={editingRole} />

            <GroupFormModal open={groupDialogOpen} onOpenChange={setGroupDialogOpen} editingGroup={editingGroup} />

            <AssignUserAccessModal assigningUser={assigningUser} onClose={() => setAssigningUser(null)} roles={roles} groups={groups} />
        </>
    );
}
