import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import { storeRole, updateRole } from '@/actions/App/Http/Controllers/SsoAccessControlController';
import InputError from '@/components/input-error';
import { EvaButton } from '@/components/evangelion/button';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import { Label } from '@/components/ui/label';
import type { RoleItem } from './types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingRole: RoleItem | null;
};

export function RoleFormModal({ open, onOpenChange, editingRole }: Props) {
    const form = useForm({
        name: '',
        slug: '',
        description: '',
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingRole) {
            form.setData({
                name: editingRole.name,
                slug: editingRole.slug,
                description: editingRole.description ?? '',
            });
        } else {
            form.setData({ name: '', slug: '', description: '' });
        }

        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingRole]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingRole) {
            form.patch(updateRole(editingRole.id).url, {
                preserveScroll: true,
                onSuccess: () => {
                    onOpenChange(false);
                    toast.success('Role updated.');
                },
            });

            return;
        }

        form.post(storeRole().url, {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                toast.success('Role created.');
            },
        });
    };

    return (
        <EvaDialog open={open} onOpenChange={onOpenChange}>
            <EvaDialogContent>
                <EvaDialogHeader>
                    <EvaDialogTitle>{editingRole ? 'Edit Role' : 'Create Role'}</EvaDialogTitle>
                    <EvaDialogDescription>Leave slug blank to generate automatically from the role name.</EvaDialogDescription>
                </EvaDialogHeader>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="role-name">Name</Label>
                        <EvaInput id="role-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                        <InputError message={form.errors.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="role-slug">Slug (optional)</Label>
                        <EvaInput id="role-slug" value={form.data.slug} onChange={(e) => form.setData('slug', e.target.value)} placeholder="e.g. admin" className="font-mono" />
                        <InputError message={form.errors.slug} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="role-description">Description</Label>
                        <EvaInput id="role-description" value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                        <InputError message={form.errors.description} />
                    </div>
                    <EvaDialogFooter>
                        <EvaButton onClick={() => onOpenChange(false)}>Cancel</EvaButton>
                        <EvaButton type="submit" variant="primary" sfx="confirm" disabled={form.processing}>
                            {form.processing ? 'Saving...' : 'Save Role'}
                        </EvaButton>
                    </EvaDialogFooter>
                </form>
            </EvaDialogContent>
        </EvaDialog>
    );
}
