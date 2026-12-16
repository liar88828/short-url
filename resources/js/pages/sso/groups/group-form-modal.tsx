import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import { store, update } from '@/actions/App/Http/Controllers/SsoGroupController';
import InputError from '@/components/input-error';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import type { ApplicationWithRoles, SsoGroupRow } from './types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingGroup: SsoGroupRow | null;
    applications: ApplicationWithRoles[];
};

export function GroupFormModal({ open, onOpenChange, editingGroup, applications }: Props) {
    const form = useForm({
        name: '',
        role_ids: [] as number[],
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingGroup) {
            form.setData({
                name: editingGroup.name,
                role_ids: editingGroup.role_ids,
            });
        } else {
            form.setData({ name: '', role_ids: [] });
        }

        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingGroup]);

    const toggleRoleId = (roleId: number) => {
        const exists = form.data.role_ids.includes(roleId);
        form.setData('role_ids', exists ? form.data.role_ids.filter((id) => id !== roleId) : [...form.data.role_ids, roleId]);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingGroup) {
            form.patch(update(editingGroup.id).url, {
                preserveScroll: true,
                onSuccess: () => {
                    onOpenChange(false);
                    toast.success('Group updated.');
                },
            });

            return;
        }

        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                toast.success('Group created.');
            },
        });
    };

    return (
        <EvaDialog open={open} onOpenChange={onOpenChange}>
            <EvaDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <EvaDialogHeader>
                    <EvaDialogTitle>{editingGroup ? 'Edit Group' : 'Add Group'}</EvaDialogTitle>
                    <EvaDialogDescription>
                        {editingGroup ? 'Update group name and the application roles granted to its members.' : 'Create a new SSO group and choose the application roles granted to its members.'}
                    </EvaDialogDescription>
                </EvaDialogHeader>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-2">
                    {editingGroup && (
                        <div className="grid items-start gap-2 sm:grid-cols-[180px_1fr] sm:items-center">
                            <Label htmlFor="group-id">Id</Label>
                            <EvaInput id="group-id" value={editingGroup.uuid} disabled className="font-mono" />
                        </div>
                    )}

                    <div className="grid items-start gap-2 sm:grid-cols-[180px_1fr] sm:items-center">
                        <Label htmlFor="group-name">
                            Name <span className="text-destructive">*</span>
                        </Label>
                        <div className="flex flex-col gap-1">
                            <EvaInput
                                id="group-name"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                placeholder="e.g. Sicantik Keuangan"
                                aria-invalid={Boolean(form.errors.name)}
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-2">
                        <h3 className="text-sm font-semibold">Application Roles</h3>
                        <Separator />

                        {applications.length === 0 ? (
                            <p className="py-4 text-sm text-muted-foreground">No application roles configured yet. Add roles on an SSO application first.</p>
                        ) : (
                            <div className="divide-y">
                                {applications.map((app) => (
                                    <div key={app.id} className="grid items-start gap-3 py-3 sm:grid-cols-[180px_1fr]">
                                        <span className="text-sm font-medium">{app.name}</span>
                                        <div className="flex flex-col gap-2">
                                            {app.roles.map((role) => (
                                                <label key={role.id} className="flex cursor-pointer items-center gap-2.5 text-sm">
                                                    <EvaCheckbox checked={form.data.role_ids.includes(role.id)} onCheckedChange={() => toggleRoleId(role.id)} />
                                                    <span>{role.name}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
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
    );
}
