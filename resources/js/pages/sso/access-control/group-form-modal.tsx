import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import { storeGroup, updateGroup } from '@/actions/App/Http/Controllers/SsoAccessControlController';
import InputError from '@/components/input-error';
import { EvaButton } from '@/components/evangelion/button';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import { Label } from '@/components/ui/label';
import type { GroupItem } from './types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingGroup: GroupItem | null;
};

export function GroupFormModal({ open, onOpenChange, editingGroup }: Props) {
    const form = useForm({
        name: '',
        slug: '',
        description: '',
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingGroup) {
            form.setData({
                name: editingGroup.name,
                slug: editingGroup.slug,
                description: editingGroup.description ?? '',
            });
        } else {
            form.setData({ name: '', slug: '', description: '' });
        }

        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingGroup]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingGroup) {
            form.patch(updateGroup(editingGroup.id).url, {
                preserveScroll: true,
                onSuccess: () => {
                    onOpenChange(false);
                    toast.success('Group updated.');
                },
            });

            return;
        }

        form.post(storeGroup().url, {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                toast.success('Group created.');
            },
        });
    };

    return (
        <EvaDialog open={open} onOpenChange={onOpenChange}>
            <EvaDialogContent>
                <EvaDialogHeader>
                    <EvaDialogTitle>{editingGroup ? 'Edit Group' : 'Create Group'}</EvaDialogTitle>
                    <EvaDialogDescription>Leave slug blank to generate automatically from the group name.</EvaDialogDescription>
                </EvaDialogHeader>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="group-name">Name</Label>
                        <EvaInput id="group-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                        <InputError message={form.errors.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="group-slug">Slug (optional)</Label>
                        <EvaInput id="group-slug" value={form.data.slug} onChange={(e) => form.setData('slug', e.target.value)} placeholder="e.g. engineering" className="font-mono" />
                        <InputError message={form.errors.slug} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="group-description">Description</Label>
                        <EvaInput id="group-description" value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                        <InputError message={form.errors.description} />
                    </div>
                    <EvaDialogFooter>
                        <EvaButton type="button" variant="monolith" onClick={() => onOpenChange(false)}>
                            Cancel
                        </EvaButton>
                        <EvaButton type="submit" variant="primary" disabled={form.processing}>
                            {form.processing ? 'Saving...' : 'Save Group'}
                        </EvaButton>
                    </EvaDialogFooter>
                </form>
            </EvaDialogContent>
        </EvaDialog>
    );
}
