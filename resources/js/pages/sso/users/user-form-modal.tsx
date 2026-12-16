import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import { store, update } from '@/actions/App/Http/Controllers/SsoUserManagementController';
import InputError from '@/components/input-error';
import { EvaButton } from '@/components/evangelion/button';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import type { RoleOption, RoleOrGroupOption, SsoUserRow } from './types';
import { UserGroupsModal } from './user-groups-modal';
import { UserRolesModal } from './user-roles-modal';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingUser: SsoUserRow | null;
    roles: RoleOption[];
    groups: RoleOrGroupOption[];
};

function toggleId(list: number[], id: number): number[] {
    return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function UserFormModal({ open, onOpenChange, editingUser, roles, groups }: Props) {
    const [rolesModalOpen, setRolesModalOpen] = useState(false);
    const [groupsModalOpen, setGroupsModalOpen] = useState(false);

    const form = useForm({
        email: '',
        work_email: '',
        username: '',
        mobile_phone: '',
        password: '',
        birthdate: '',
        first_name: '',
        last_name: '',
        image_url: '',
        is_locked: false,
        role_ids: [] as number[],
        group_ids: [] as number[],
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingUser) {
            const [fallbackFirst, ...fallbackRest] = editingUser.name.trim().split(/\s+/);
            form.setData({
                email: editingUser.email,
                work_email: editingUser.work_email ?? '',
                username: editingUser.username ?? '',
                mobile_phone: editingUser.mobile_phone ?? '',
                password: '',
                birthdate: editingUser.birthdate ?? '',
                first_name: editingUser.first_name ?? fallbackFirst ?? '',
                last_name: editingUser.last_name ?? fallbackRest.join(' '),
                image_url: editingUser.image_url ?? '',
                is_locked: editingUser.is_locked,
                role_ids: editingUser.roles.map((r) => r.id),
                group_ids: editingUser.groups.map((g) => g.id),
            });
        } else {
            form.setData({
                email: '',
                work_email: '',
                username: '',
                mobile_phone: '',
                password: '',
                birthdate: '',
                first_name: '',
                last_name: '',
                image_url: '',
                is_locked: false,
                role_ids: [],
                group_ids: [],
            });
        }

        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingUser]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingUser) {
            form.patch(update(editingUser.id).url, {
                preserveScroll: true,
                onSuccess: () => {
                    onOpenChange(false);
                    toast.success('User updated.');
                },
            });

            return;
        }

        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                toast.success('User created.');
            },
        });
    };

    return (
        <>
            <EvaDialog open={open} onOpenChange={onOpenChange}>
                <EvaDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <EvaDialogHeader>
                        <EvaDialogTitle>{editingUser ? 'Edit User' : 'Add User'}</EvaDialogTitle>
                        <EvaDialogDescription>
                            {editingUser ? 'Update user profile details, credentials, and assigned SSO roles and groups.' : 'Fill in the user profile information to register a new SSO account.'}
                        </EvaDialogDescription>
                    </EvaDialogHeader>

                    <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-2">
                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="sso-user-email">
                                Email <span className="text-destructive">*</span>
                            </Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="sso-user-email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    aria-invalid={Boolean(form.errors.email)}
                                    required
                                />
                                <InputError message={form.errors.email} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                            <Label htmlFor="sso-user-work-email" className="sm:pt-2.5">
                                Work Email
                            </Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="sso-user-work-email"
                                    type="email"
                                    value={form.data.work_email}
                                    onChange={(e) => form.setData('work_email', e.target.value)}
                                    placeholder="user@institution.ac.id"
                                    aria-invalid={Boolean(form.errors.work_email)}
                                />
                                <p className="text-xs text-muted-foreground">Optional institutional or work email address.</p>
                                <InputError message={form.errors.work_email} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="sso-user-username">Username</Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="sso-user-username"
                                    value={form.data.username}
                                    onChange={(e) => form.setData('username', e.target.value)}
                                    placeholder="e.g. 21103041066"
                                    className="font-mono"
                                    aria-invalid={Boolean(form.errors.username)}
                                />
                                <InputError message={form.errors.username} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="sso-user-mobile-phone">Mobile phone</Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="sso-user-mobile-phone"
                                    type="tel"
                                    value={form.data.mobile_phone}
                                    onChange={(e) => form.setData('mobile_phone', e.target.value)}
                                    placeholder="e.g. 081234567890"
                                    aria-invalid={Boolean(form.errors.mobile_phone)}
                                />
                                <InputError message={form.errors.mobile_phone} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="sso-user-password">Password</Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="sso-user-password"
                                    type="password"
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    placeholder={editingUser ? 'Leave blank to keep current password' : 'Leave blank to auto-generate'}
                                    aria-invalid={Boolean(form.errors.password)}
                                />
                                <InputError message={form.errors.password} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="sso-user-birthdate">Birthdate</Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="sso-user-birthdate"
                                    type="date"
                                    value={form.data.birthdate}
                                    onChange={(e) => form.setData('birthdate', e.target.value)}
                                    aria-invalid={Boolean(form.errors.birthdate)}
                                />
                                <InputError message={form.errors.birthdate} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="sso-user-first-name">
                                First name <span className="text-destructive">*</span>
                            </Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="sso-user-first-name"
                                    value={form.data.first_name}
                                    onChange={(e) => form.setData('first_name', e.target.value)}
                                    aria-invalid={Boolean(form.errors.first_name)}
                                    required
                                />
                                <InputError message={form.errors.first_name} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="sso-user-last-name">Last name</Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="sso-user-last-name"
                                    value={form.data.last_name}
                                    onChange={(e) => form.setData('last_name', e.target.value)}
                                    aria-invalid={Boolean(form.errors.last_name)}
                                />
                                <InputError message={form.errors.last_name} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="sso-user-image-url">Image URL</Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="sso-user-image-url"
                                    type="url"
                                    value={form.data.image_url}
                                    onChange={(e) => form.setData('image_url', e.target.value)}
                                    placeholder="https://example.com/avatar.jpg"
                                    aria-invalid={Boolean(form.errors.image_url)}
                                />
                                <InputError message={form.errors.image_url} />
                            </div>
                        </div>

                        <Separator />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="flex items-center justify-between gap-3 border border-[var(--eu-border-soft)] bg-[var(--eu-surface-2)] p-3">
                                <div className="flex flex-col gap-0.5">
                                    <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Roles</Label>
                                    <p className="text-xs text-muted-foreground">{form.data.role_ids.length} selected</p>
                                </div>
                                <EvaButton size="sm" onClick={() => setRolesModalOpen(true)}>
                                    Select Roles
                                </EvaButton>
                            </div>

                            <div className="flex items-center justify-between gap-3 border border-[var(--eu-border-soft)] bg-[var(--eu-surface-2)] p-3">
                                <div className="flex flex-col gap-0.5">
                                    <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Groups</Label>
                                    <p className="text-xs text-muted-foreground">{form.data.group_ids.length} selected</p>
                                </div>
                                <EvaButton size="sm" onClick={() => setGroupsModalOpen(true)}>
                                    Select Groups
                                </EvaButton>
                            </div>
                        </div>

                        <EvaDialogFooter className="pt-2">
                            <EvaButton onClick={() => onOpenChange(false)}>Cancel</EvaButton>
                            <EvaButton type="submit" variant="primary" sfx="confirm" disabled={form.processing}>
                                {form.processing && <Spinner data-icon="inline-start" />}
                                Submit
                            </EvaButton>
                        </EvaDialogFooter>
                    </form>
                </EvaDialogContent>
            </EvaDialog>

            <UserRolesModal
                open={rolesModalOpen}
                onOpenChange={setRolesModalOpen}
                roles={roles}
                selectedRoleIds={form.data.role_ids}
                onToggleRole={(roleId) => form.setData('role_ids', toggleId(form.data.role_ids, roleId))}
            />

            <UserGroupsModal
                open={groupsModalOpen}
                onOpenChange={setGroupsModalOpen}
                groups={groups}
                selectedGroupIds={form.data.group_ids}
                onToggleGroup={(groupId) => form.setData('group_ids', toggleId(form.data.group_ids, groupId))}
            />
        </>
    );
}
