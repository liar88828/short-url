import { useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { store, update } from '@/actions/App/Http/Controllers/SsoClientController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import type { SsoClientItem } from './types';

type InlineRoleInput = {
    name: string;
    description: string;
};

type ApplicationFormModalProps = {
    open: boolean;
    client: SsoClientItem | null;
    onClose: () => void;
};

function FormFieldRow({ htmlFor, label, required = false, helper, error, children }: { htmlFor?: string; label: string; required?: boolean; helper?: string; error?: string; children: ReactNode }) {
    return (
        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
            <Label htmlFor={htmlFor} className="sm:pt-2.5">
                {label} {required && <span className="text-destructive">*</span>}
            </Label>
            <div className="flex flex-col gap-1">
                {children}
                {helper && <p className="text-xs text-muted-foreground">{helper}</p>}
                <InputError message={error} />
            </div>
        </div>
    );
}

function ApplicationFormBody({ client, onClose }: { client: SsoClientItem | null; onClose: () => void }) {
    const isEditing = client !== null;

    const form = useForm<{
        name: string;
        description: string;
        confidential: boolean;
        require_registration: boolean;
        skip_authorization: boolean;
        redirect_url: string;
        redirect_uris: string[];
        origin_url: string;
        logout_url: string;
        redirect_path: string;
        logo: File | null;
        roles: InlineRoleInput[];
        _method?: 'PATCH';
    }>({
        name: client?.name ?? '',
        description: client?.description ?? '',
        confidential: client?.confidential ?? true,
        require_registration: client?.require_registration ?? false,
        skip_authorization: client?.skip_authorization ?? false,
        redirect_url: client?.redirect_uris[0] ?? '',
        redirect_uris: client?.redirect_uris ?? [],
        origin_url: client?.origin_url ?? '',
        logout_url: client?.logout_url ?? '',
        redirect_path: client?.redirect_path ?? '',
        logo: null,
        roles: isEditing ? [] : [{ name: '', description: '' }],
    });

    const logoPreviewUrl = useMemo(() => {
        if (!form.data.logo) {
            return null;
        }

        return URL.createObjectURL(form.data.logo);
    }, [form.data.logo]);

    useEffect(() => {
        return () => {
            if (logoPreviewUrl) {
                URL.revokeObjectURL(logoPreviewUrl);
            }
        };
    }, [logoPreviewUrl]);

    const addRoleRow = () => {
        form.setData('roles', [...form.data.roles, { name: '', description: '' }]);
    };

    const updateRoleRow = (rowIndex: number, field: keyof InlineRoleInput, value: string) => {
        form.setData(
            'roles',
            form.data.roles.map((row, i) => (i === rowIndex ? { ...row, [field]: value } : row)),
        );
    };

    const removeRoleRow = (rowIndex: number) => {
        form.setData(
            'roles',
            form.data.roles.filter((_, i) => i !== rowIndex),
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const redirectUris = form.data.redirect_url.trim() ? [form.data.redirect_url.trim()] : [];

        if (isEditing) {
            form.transform((data) => ({
                ...data,
                redirect_uris: redirectUris,
                _method: 'PATCH',
            }));
            form.post(update(client.id).url, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    onClose();
                    toast.success('Application updated.');
                },
            });

            return;
        }

        const filteredRoles = form.data.roles.filter((r) => r.name.trim() !== '');
        form.transform((data) => ({
            ...data,
            redirect_uris: redirectUris,
            roles: filteredRoles,
        }));
        form.post(store().url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                toast.success('Application created.');
            },
        });
    };

    const redirectError = form.errors.redirect_url || form.errors.redirect_uris;

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-2">
            <FormFieldRow htmlFor="app-name" label="Name" required error={form.errors.name}>
                <Input
                    id="app-name"
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                    placeholder="Enter application name"
                    aria-invalid={Boolean(form.errors.name)}
                    required
                />
            </FormFieldRow>

            <FormFieldRow htmlFor="app-description" label="Description" error={form.errors.description}>
                <Input
                    id="app-description"
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                    placeholder="Enter application description"
                    aria-invalid={Boolean(form.errors.description)}
                />
            </FormFieldRow>

            <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                <span className="hidden sm:block" />
                <div className="flex flex-col gap-2.5">
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox checked={form.data.confidential} onCheckedChange={(checked) => form.setData('confidential', Boolean(checked))} />
                        <span>Require Client Authentication</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox checked={form.data.require_registration} onCheckedChange={(checked) => form.setData('require_registration', Boolean(checked))} />
                        <span>Require Registration</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox checked={form.data.skip_authorization} onCheckedChange={(checked) => form.setData('skip_authorization', Boolean(checked))} />
                        <span>Trusted Application</span>
                    </label>
                </div>
            </div>

            <FormFieldRow htmlFor="app-redirect-url" label="Redirect URL" required helper="e.g. https://myapp.com/auth/callback" error={redirectError}>
                <Input
                    id="app-redirect-url"
                    type="url"
                    value={form.data.redirect_url}
                    onChange={(e) => form.setData('redirect_url', e.target.value)}
                    placeholder="https://myapp.com/auth/callback"
                    className="font-mono"
                    aria-invalid={Boolean(redirectError)}
                    required
                />
            </FormFieldRow>

            <FormFieldRow htmlFor="app-origin-url" label="Origin URL" required helper="e.g. https://myapp.com" error={form.errors.origin_url}>
                <Input
                    id="app-origin-url"
                    type="url"
                    value={form.data.origin_url}
                    onChange={(e) => form.setData('origin_url', e.target.value)}
                    placeholder="https://myapp.com"
                    className="font-mono"
                    aria-invalid={Boolean(form.errors.origin_url)}
                    required
                />
            </FormFieldRow>

            <FormFieldRow htmlFor="app-logout-url" label="Logout URL" helper="e.g. https://myapp.com/auth/logout?prompt=none" error={form.errors.logout_url}>
                <Input
                    id="app-logout-url"
                    type="url"
                    value={form.data.logout_url}
                    onChange={(e) => form.setData('logout_url', e.target.value)}
                    placeholder="https://myapp.com/auth/logout?prompt=none"
                    className="font-mono"
                    aria-invalid={Boolean(form.errors.logout_url)}
                />
            </FormFieldRow>

            <FormFieldRow htmlFor="app-redirect-path" label="Redirect Path" helper='e.g. "dashboard", "admin/dashboard"' error={form.errors.redirect_path}>
                <Input
                    id="app-redirect-path"
                    value={form.data.redirect_path}
                    onChange={(e) => form.setData('redirect_path', e.target.value)}
                    placeholder='e.g. "dashboard", "admin/dashboard"'
                    aria-invalid={Boolean(form.errors.redirect_path)}
                />
            </FormFieldRow>

            <FormFieldRow htmlFor="app-logo" label="Logo" error={form.errors.logo}>
                <div className="flex flex-col gap-3">
                    <Input id="app-logo" type="file" accept="image/*" onChange={(e) => form.setData('logo', e.target.files?.[0] ?? null)} />

                    {(client?.logo_url || logoPreviewUrl) && (
                        <div className="flex flex-wrap items-center gap-4">
                            {client?.logo_url && (
                                <div className="flex items-center gap-2.5 rounded-md border bg-muted/30 p-2">
                                    <img src={client.logo_url} alt={`${client.name} current logo`} className="size-12 rounded-md border bg-background object-contain" />
                                    <div className="flex flex-col text-xs">
                                        <span className="font-medium">Current logo</span>
                                        <span className="text-muted-foreground">Saved on server</span>
                                    </div>
                                </div>
                            )}

                            {logoPreviewUrl && (
                                <div className="flex items-center gap-2.5 rounded-md border border-primary/40 bg-primary/5 p-2">
                                    <img src={logoPreviewUrl} alt="New logo preview" className="size-12 rounded-md border bg-background object-contain" />
                                    <div className="flex flex-col text-xs">
                                        <span className="font-medium text-primary">New upload</span>
                                        <span className="max-w-36 truncate text-muted-foreground">{form.data.logo?.name}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </FormFieldRow>

            {!isEditing && (
                <>
                    <Separator />

                    <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <Button type="button" size="sm" variant="secondary" onClick={addRoleRow}>
                                <Plus data-icon="inline-start" />
                                Add role
                            </Button>
                            <span className="text-xs text-muted-foreground">Initial roles for this application</span>
                        </div>

                        {form.data.roles.length > 0 && (
                            <div className="flex flex-col gap-2 rounded-md border p-3">
                                <div className="grid grid-cols-[1fr_1fr_auto] gap-2 text-xs font-medium text-muted-foreground">
                                    <span>
                                        Name <span className="text-destructive">*</span>
                                    </span>
                                    <span>Description</span>
                                    <span className="w-8 text-center">Action</span>
                                </div>
                                {form.data.roles.map((roleRow, rowIndex) => (
                                    <div key={rowIndex} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                                        <Input value={roleRow.name} onChange={(e) => updateRoleRow(rowIndex, 'name', e.target.value)} placeholder="Role name" />
                                        <Input value={roleRow.description} onChange={(e) => updateRoleRow(rowIndex, 'description', e.target.value)} placeholder="Role description" />
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="ghost"
                                            className="text-destructive hover:text-destructive"
                                            onClick={() => removeRoleRow(rowIndex)}
                                            aria-label="Remove role row"
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}

            <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={onClose}>
                    Cancel
                </Button>
                <Button type="submit" disabled={form.processing}>
                    {form.processing && <Spinner data-icon="inline-start" />}
                    Submit
                </Button>
            </DialogFooter>
        </form>
    );
}

export function ApplicationFormModal({ open, client, onClose }: ApplicationFormModalProps) {
    const isEditing = client !== null;

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="uppercase">{isEditing ? 'Edit Application' : 'Add Application'}</DialogTitle>
                    <DialogDescription>
                        {isEditing ? 'Update SSO client settings and callback URLs.' : 'Register a new OAuth2 client application and optionally define its initial roles.'}
                    </DialogDescription>
                </DialogHeader>

                {open && <ApplicationFormBody key={client?.id ?? 'create'} client={client} onClose={onClose} />}
            </DialogContent>
        </Dialog>
    );
}
