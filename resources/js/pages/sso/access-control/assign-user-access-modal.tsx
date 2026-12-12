import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import { syncUserAccess } from '@/actions/App/Http/Controllers/SsoAccessControlController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import type { GroupItem, RoleItem, UserAccessItem } from './types';

type Props = {
    assigningUser: UserAccessItem | null;
    onClose: () => void;
    roles: RoleItem[];
    groups: GroupItem[];
};

function toggleId(list: number[], id: number): number[] {
    return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function AssignUserAccessModal({ assigningUser, onClose, roles, groups }: Props) {
    const form = useForm({
        role_ids: [] as number[],
        group_ids: [] as number[],
    });

    useEffect(() => {
        if (!assigningUser) {
            return;
        }

        form.setData({
            role_ids: assigningUser.roles.map((r) => r.id),
            group_ids: assigningUser.groups.map((g) => g.id),
        });
        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [assigningUser]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!assigningUser) {
            return;
        }

        form.put(syncUserAccess(assigningUser.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                toast.success('User access updated.');
            },
        });
    };

    return (
        <Dialog open={assigningUser !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Assign Roles &amp; Groups</DialogTitle>
                    <DialogDescription>{assigningUser ? `${assigningUser.name} (${assigningUser.email})` : ''}</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                    <div className="flex flex-col gap-2.5">
                        <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Roles</Label>
                        {roles.length === 0 ? (
                            <p className="text-xs text-muted-foreground">No roles available. Create one in the Roles tab first.</p>
                        ) : (
                            <div className="grid max-h-40 gap-2 overflow-y-auto rounded-lg border p-3">
                                {roles.map((role) => (
                                    <label key={role.id} className="flex cursor-pointer items-center gap-2.5 text-sm">
                                        <Checkbox checked={form.data.role_ids.includes(role.id)} onCheckedChange={() => form.setData('role_ids', toggleId(form.data.role_ids, role.id))} />
                                        <span className="font-medium">{role.name}</span>
                                        <Badge variant="outline" className="ml-auto font-mono text-[10px]">
                                            {role.slug}
                                        </Badge>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-2.5">
                        <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Groups</Label>
                        {groups.length === 0 ? (
                            <p className="text-xs text-muted-foreground">No groups available. Create one in the Groups tab first.</p>
                        ) : (
                            <div className="grid max-h-40 gap-2 overflow-y-auto rounded-lg border p-3">
                                {groups.map((group) => (
                                    <label key={group.id} className="flex cursor-pointer items-center gap-2.5 text-sm">
                                        <Checkbox checked={form.data.group_ids.includes(group.id)} onCheckedChange={() => form.setData('group_ids', toggleId(form.data.group_ids, group.id))} />
                                        <span className="font-medium">{group.name}</span>
                                        <Badge variant="outline" className="ml-auto font-mono text-[10px]">
                                            {group.slug}
                                        </Badge>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Saving...' : 'Save Assignments'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
