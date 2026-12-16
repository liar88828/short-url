import { useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { Plus, Search, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { attachUser, detachUser } from '@/actions/App/Http/Controllers/SsoClientRoleController';
import { EvaBadge } from '@/components/evangelion/badge';
import { EvaButton } from '@/components/evangelion/button';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@/components/ui/combobox';
import { Spinner } from '@/components/ui/spinner';

export type RoleUserItem = {
    id: number;
    name: string;
    email: string;
    username: string | null;
};

export type RoleWithUsers = {
    id: number;
    uuid: string;
    name: string;
    slug: string;
    description: string | null;
    users_count: number;
    users: RoleUserItem[];
};

type Props = {
    open: boolean;
    clientId: string;
    clientName: string;
    role: RoleWithUsers | null;
    availableUsers: RoleUserItem[];
    onClose: () => void;
};

type ComboboxUserItem = RoleUserItem & {
    display: string;
};

export function RoleUsersModal({ open, clientId, clientName, role, availableUsers, onClose }: Props) {
    const dialogContentRef = useRef<HTMLDivElement>(null);
    const [selectedUserId, setSelectedUserId] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const unassignedUsers = useMemo<ComboboxUserItem[]>(() => {
        const assignedIds = new Set(role ? role.users.map((u) => u.id) : []);

        return availableUsers
            .filter((u) => !assignedIds.has(u.id))
            .map((u) => ({
                ...u,
                display: `${u.name} (${u.username || u.email})`,
            }));
    }, [availableUsers, role]);

    const selectedUserItem = useMemo(() => unassignedUsers.find((u) => String(u.id) === selectedUserId) ?? null, [unassignedUsers, selectedUserId]);

    const filteredAssignedUsers = useMemo(() => {
        if (!role) {
            return [];
        }

        const q = searchQuery.trim().toLowerCase();

        if (!q) {
            return role.users;
        }

        return role.users.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.username ?? '').toLowerCase().includes(q));
    }, [role, searchQuery]);

    const handleAttach = () => {
        if (!role || !selectedUserId) {
            return;
        }

        setSubmitting(true);
        router.post(
            attachUser([clientId, role.id]).url,
            { user_id: Number.parseInt(selectedUserId, 10) },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedUserId('');
                    toast.success('User added to role.');
                },
                onError: () => {
                    toast.error('Failed to add user to role.');
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const handleDetach = (user: RoleUserItem) => {
        if (!role) {
            return;
        }

        if (!window.confirm(`Remove "${user.name}" from role "${role.name}"?`)) {
            return;
        }

        router.delete(detachUser([clientId, role.id, user.id]).url, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('User removed from role.');
            },
            onError: () => {
                toast.error('Failed to remove user from role.');
            },
        });
    };

    return (
        <EvaDialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) {
                    setSelectedUserId('');
                    setSearchQuery('');
                    onClose();
                }
            }}
        >
            <EvaDialogContent ref={dialogContentRef} className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
                <EvaDialogHeader>
                    <EvaDialogTitle className="flex items-center gap-2">
                        <Users className="size-4 text-primary" />
                        <span>Users in Role: {role?.name}</span>
                        {role && <EvaBadge variant="monolith">{role.users_count} total</EvaBadge>}
                    </EvaDialogTitle>
                    <EvaDialogDescription>
                        Manage registered users assigned to <span className="font-medium text-foreground">{role?.name}</span> on {clientName}.
                    </EvaDialogDescription>
                </EvaDialogHeader>

                {role && (
                    <div className="flex flex-col gap-4 pt-2">
                        {/* Add User Bar */}
                        <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3 sm:flex-row sm:items-center">
                            <div className="min-w-0 flex-1">
                                <Combobox<ComboboxUserItem>
                                    items={unassignedUsers}
                                    value={selectedUserItem}
                                    itemToStringLabel={(item) => item.display}
                                    itemToStringValue={(item) => String(item.id)}
                                    onValueChange={(item) => setSelectedUserId(item ? String(item.id) : '')}
                                    disabled={unassignedUsers.length === 0 || submitting}
                                >
                                    <ComboboxInput
                                        showClear={selectedUserItem !== null}
                                        placeholder={unassignedUsers.length === 0 ? 'All users are already assigned' : `Search & select user (${unassignedUsers.length})...`}
                                        aria-label="Search and select user"
                                        className="w-full bg-background"
                                    />
                                    <ComboboxContent container={dialogContentRef}>
                                        <ComboboxEmpty>User not found.</ComboboxEmpty>
                                        <ComboboxList>
                                            {(item: ComboboxUserItem) => (
                                                <ComboboxItem key={item.id} value={item} className="text-xs">
                                                    <div className="flex min-w-0 flex-col">
                                                        <span className="truncate font-medium">{item.name}</span>
                                                        <span className="truncate text-[11px] text-muted-foreground">
                                                            {item.username ? `@${item.username} · ` : ''}
                                                            {item.email}
                                                        </span>
                                                    </div>
                                                </ComboboxItem>
                                            )}
                                        </ComboboxList>
                                    </ComboboxContent>
                                </Combobox>
                            </div>

                            <EvaButton type="button" variant="primary" onClick={handleAttach} disabled={!selectedUserId || submitting} className="shrink-0">
                                {submitting ? <Spinner data-icon="inline-start" /> : <Plus className="mr-1 size-4" />}
                                Add User
                            </EvaButton>
                        </div>

                        {/* Search Assigned Users */}
                        {role.users.length > 0 && (
                            <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <EvaInput
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Filter assigned users by name, username, or email..."
                                    className="pl-9"
                                />
                            </div>
                        )}

                        {/* Assigned Users List */}
                        <div className="max-h-80 overflow-y-auto rounded-lg border">
                            {filteredAssignedUsers.length === 0 ? (
                                <div className="py-10 text-center text-sm text-muted-foreground">
                                    {role.users.length === 0 ? 'No users assigned to this role yet.' : 'No assigned users match your filter.'}
                                </div>
                            ) : (
                                <div className="divide-y">
                                    {filteredAssignedUsers.map((user) => (
                                        <div key={user.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-muted/40">
                                            <div className="min-w-0">
                                                <div className="truncate font-medium text-foreground">{user.name}</div>
                                                <div className="truncate text-xs text-muted-foreground">
                                                    {user.username ? `@${user.username} · ` : ''}
                                                    {user.email}
                                                </div>
                                            </div>
                                            <EvaButton type="button" size="icon" variant="emergency" className="size-8 shrink-0" onClick={() => handleDetach(user)} aria-label={`Remove ${user.name}`}>
                                                <Trash2 className="size-4" />
                                            </EvaButton>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </EvaDialogContent>
        </EvaDialog>
    );
}
