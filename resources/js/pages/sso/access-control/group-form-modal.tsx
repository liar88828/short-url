import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import { storeGroup, updateGroup } from '@/actions/App/Http/Controllers/SsoAccessControlController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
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
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{editingGroup ? 'Edit Group' : 'Create Group'}</DialogTitle>
                    <DialogDescription>Leave slug blank to generate automatically from the group name.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="group-name">Name</Label>
                        <Input id="group-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                        <InputError message={form.errors.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="group-slug">Slug (optional)</Label>
                        <Input id="group-slug" value={form.data.slug} onChange={(e) => form.setData('slug', e.target.value)} placeholder="e.g. engineering" className="font-mono" />
                        <InputError message={form.errors.slug} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="group-description">Description</Label>
                        <Input id="group-description" value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                        <InputError message={form.errors.description} />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Saving...' : 'Save Group'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
