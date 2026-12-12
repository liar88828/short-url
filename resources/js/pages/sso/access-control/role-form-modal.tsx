import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import { storeRole, updateRole } from '@/actions/App/Http/Controllers/SsoAccessControlController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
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
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{editingRole ? 'Edit Role' : 'Create Role'}</DialogTitle>
                    <DialogDescription>Leave slug blank to generate automatically from the role name.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="role-name">Name</Label>
                        <Input id="role-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                        <InputError message={form.errors.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="role-slug">Slug (optional)</Label>
                        <Input id="role-slug" value={form.data.slug} onChange={(e) => form.setData('slug', e.target.value)} placeholder="e.g. admin" className="font-mono" />
                        <InputError message={form.errors.slug} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="role-description">Description</Label>
                        <Input id="role-description" value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                        <InputError message={form.errors.description} />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Saving...' : 'Save Role'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
