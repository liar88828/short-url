import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { store, update } from '@/actions/App/Http/Controllers/SsoClientController';
import InputError from '@/components/input-error';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { createObjectUrlSafe, normalizeSecondaryUrls, resolveOriginFromUrl } from '@/lib/utils';
import type { SecondaryUrlItem, SsoClientItem } from './types';

type InlineRoleInput = {
    name: string;
    description: string;
};

type ApplicationFormModalProps = {
    open: boolean;
    client: SsoClientItem | null;
    allowBasicMode?: boolean;
    fromPortal?: boolean;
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

function ApplicationFormBody({ client, allowBasicMode = false, fromPortal = false, onClose }: { client: SsoClientItem | null; allowBasicMode?: boolean; fromPortal?: boolean; onClose: () => void }) {
    const isEditing = client !== null;
    const [mode, setMode] = useState<'basic' | 'normal'>(!isEditing && allowBasicMode ? 'basic' : 'normal');
    const isBasic = !isEditing && allowBasicMode && mode === 'basic';
    const [masterUrlInput, setMasterUrlInput] = useState<string>(client?.origin_url ?? '');

    const form = useForm<{
        name: string;
        description: string;
        confidential: boolean;
        require_registration: boolean;
        skip_authorization: boolean;
        redirect_url: string;
        redirect_uris: string[];
        origin_url: string;
        secondary_urls: SecondaryUrlItem[];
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
        secondary_urls: client?.secondary_urls ?? [],
        logout_url: client?.logout_url ?? '',
        redirect_path: client?.redirect_path ?? '',
        logo: null,
        roles: isEditing ? [] : [{ name: '', description: '' }],
    });

    const logoPreviewUrl = useMemo(() => createObjectUrlSafe(form.data.logo), [form.data.logo]);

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
        const normalizedSecondaries = normalizeSecondaryUrls(form.data.secondary_urls);

        const redirectUris = [
            ...(form.data.redirect_url.trim() ? [form.data.redirect_url.trim()] : []),
            ...normalizedSecondaries.filter((item) => item.active && item.redirect_url !== '').map((item) => item.redirect_url),
        ];

        if (isEditing) {
            form.transform((data) => ({
                ...data,
                redirect_uris: redirectUris,
                secondary_urls: normalizedSecondaries,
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

        const filteredRoles = isBasic ? [] : form.data.roles.filter((r) => r.name.trim() !== '');
        form.transform((data) => ({
            ...data,
            basic_mode: isBasic,
            from_portal: fromPortal,
            redirect_uris: isBasic ? [] : redirectUris,
            redirect_url: isBasic ? '' : data.redirect_url,
            origin_url: isBasic ? '' : data.origin_url,
            secondary_urls: isBasic ? [] : normalizedSecondaries,
            roles: filteredRoles,
        }));
        form.post(store().url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                toast.success(isBasic ? 'Website added.' : 'Application created.');
            },
        });
    };

    const handleMasterUrlInputChange = (value: string) => {
        setMasterUrlInput(value);
        const trimmed = value.trim();

        if (trimmed === '') {
            form.setData((prev) => ({
                ...prev,
                origin_url: '',
                redirect_url: '',
            }));

            return;
        }

        const originUrl = resolveOriginFromUrl(trimmed);

        form.setData((prev) => ({
            ...prev,
            origin_url: originUrl,
            redirect_url: `${originUrl}/auth/callback`,
        }));
    };

    const addSecondaryUrlRow = () => {
        form.setData('secondary_urls', [...form.data.secondary_urls, { url: '', redirect_url: '', active: true }]);
    };

    const updateSecondaryUrlRow = (rowIndex: number, patch: Partial<SecondaryUrlItem>) => {
        form.setData(
            'secondary_urls',
            form.data.secondary_urls.map((row, idx) => {
                if (idx !== rowIndex) {
                    return row;
                }

                const nextUrl = patch.url !== undefined ? patch.url : row.url;
                const origin = nextUrl.trim() ? resolveOriginFromUrl(nextUrl) : '';

                return {
                    ...row,
                    ...patch,
                    redirect_url: origin ? `${origin}/auth/callback` : '',
                };
            }),
        );
    };

    const removeSecondaryUrlRow = (rowIndex: number) => {
        form.setData(
            'secondary_urls',
            form.data.secondary_urls.filter((_, idx) => idx !== rowIndex),
        );
    };

    const redirectError = form.errors.redirect_url || form.errors.redirect_uris;

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-2">
            {!isEditing && allowBasicMode && (
                <div className="eu-seg grid w-full grid-cols-2" role="group" aria-label="Registration mode">
                    <button type="button" className="eu-seg-item justify-center" data-selected={mode === 'basic' ? '' : undefined} onClick={() => setMode('basic')}>
                        Basic
                    </button>
                    <button type="button" className="eu-seg-item justify-center" data-selected={mode === 'normal' ? '' : undefined} onClick={() => setMode('normal')}>
                        Normal (OAuth2)
                    </button>
                </div>
            )}

            <FormFieldRow htmlFor="app-name" label="Name" required error={form.errors.name}>
                <EvaInput
                    id="app-name"
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                    placeholder="Enter application name"
                    aria-invalid={Boolean(form.errors.name)}
                    required
                />
            </FormFieldRow>

            <FormFieldRow htmlFor="app-description" label="Description" error={form.errors.description}>
                <EvaInput
                    id="app-description"
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                    placeholder="Enter application description"
                    aria-invalid={Boolean(form.errors.description)}
                />
            </FormFieldRow>

            {!isBasic && (
                <>
                    <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                        <span className="hidden sm:block" />
                        <div className="flex flex-col gap-2.5">
                            <label className="flex cursor-pointer items-center gap-2 text-sm">
                                <EvaCheckbox checked={form.data.confidential} onCheckedChange={(checked) => form.setData('confidential', Boolean(checked))} />
                                <span>Require Client Authentication</span>
                            </label>

                            <label className="flex cursor-pointer items-center gap-2 text-sm">
                                <EvaCheckbox checked={form.data.require_registration} onCheckedChange={(checked) => form.setData('require_registration', Boolean(checked))} />
                                <span>Require Registration</span>
                            </label>

                            <label className="flex cursor-pointer items-center gap-2 text-sm">
                                <EvaCheckbox checked={form.data.skip_authorization} onCheckedChange={(checked) => form.setData('skip_authorization', Boolean(checked))} />
                                <span>Trusted Application</span>
                            </label>
                        </div>
                    </div>
                    <FormFieldRow
                        htmlFor="app-master-url"
                        label="Master"
                        helper="Masukkan base URL aplikasi utama (mengisi Origin URL & Redirect URL /auth/callback otomatis), lalu klik Add untuk menambah Secondary URL yang bisa aktif bersamaan."
                    >
                        <div className="flex flex-col gap-2.5">
                            <div className="flex items-center gap-2">
                                <EvaInput
                                    id="app-master-url"
                                    type="url"
                                    value={masterUrlInput}
                                    onChange={(e) => handleMasterUrlInputChange(e.target.value)}
                                    placeholder="http://wisuda-unwahas.test"
                                    className="font-mono"
                                />
                                <EvaButton type="button" variant="monolith" size="sm" onClick={addSecondaryUrlRow} className="shrink-0">
                                    <Plus className="mr-1 size-4" />
                                    Add
                                </EvaButton>
                            </div>

                            {form.data.secondary_urls.length > 0 && (
                                <div className="flex flex-col gap-2 rounded-lg border bg-muted/25 p-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-muted-foreground">Secondary URLs</span>
                                        <span className="text-[11px] text-muted-foreground">{form.data.secondary_urls.filter((u) => u.active && u.url.trim() !== '').length} aktif bersamaan</span>
                                    </div>

                                    {form.data.secondary_urls.map((item, idx) => {
                                        const derivedCallback = item.url.trim() ? `${resolveOriginFromUrl(item.url)}/auth/callback` : '';

                                        return (
                                            <div key={idx} className="flex flex-col gap-1 rounded-md border bg-background p-2.5">
                                                <div className="flex items-center gap-2">
                                                    <label className="flex shrink-0 cursor-pointer items-center gap-1.5" title="Aktifkan URL ini agar client dapat login bersamaan">
                                                        <EvaCheckbox checked={item.active} onCheckedChange={(checked) => updateSecondaryUrlRow(idx, { active: Boolean(checked) })} />
                                                        {/* <Badge variant={item.active ? 'default' : 'secondary'} className="text-[10px]">
                                                    {item.active ? 'Active' : 'Off'}
                                                </Badge> */}
                                                    </label>

                                                    <EvaInput
                                                        type="url"
                                                        value={item.url}
                                                        onChange={(e) => updateSecondaryUrlRow(idx, { url: e.target.value })}
                                                        placeholder="http://client-lain.test"
                                                        className="h-8 font-mono text-xs"
                                                        required
                                                    />

                                                    <EvaButton
                                                        type="button"
                                                        size="icon"
                                                        variant="emergency"
                                                        className="size-8 shrink-0"
                                                        onClick={() => removeSecondaryUrlRow(idx)}
                                                        aria-label="Remove secondary URL"
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </EvaButton>
                                                </div>

                                                {derivedCallback && (
                                                    <p className="pl-1 font-mono text-[11px] text-muted-foreground">
                                                        Callback: <span className="text-foreground">{derivedCallback}</span>
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </FormFieldRow>
                    <FormFieldRow htmlFor="app-origin-url" label="Origin URL" required helper="e.g. https://myapp.com" error={form.errors.origin_url}>
                        <EvaInput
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
                    <FormFieldRow htmlFor="app-redirect-url" label="Redirect URL" required helper="e.g. https://myapp.com/auth/callback" error={redirectError}>
                        <EvaInput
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

                    <FormFieldRow htmlFor="app-logout-url" label="Logout URL" helper="e.g. https://myapp.com/auth/logout?prompt=none" error={form.errors.logout_url}>
                        <EvaInput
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
                        <EvaInput
                            id="app-redirect-path"
                            value={form.data.redirect_path}
                            onChange={(e) => form.setData('redirect_path', e.target.value)}
                            placeholder='e.g. "dashboard", "admin/dashboard"'
                            aria-invalid={Boolean(form.errors.redirect_path)}
                        />
                    </FormFieldRow>
                </>
            )}

            <FormFieldRow htmlFor="app-logo" label="Logo" error={form.errors.logo}>
                <div className="flex flex-col gap-3">
                    <EvaInput id="app-logo" type="file" accept="image/*" onChange={(e) => form.setData('logo', e.target.files?.[0] ?? null)} />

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

            {!isEditing && !isBasic && (
                <>
                    <Separator />

                    <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <EvaButton type="button" size="sm" variant="default" onClick={addRoleRow}>
                                <Plus data-icon="inline-start" />
                                Add role
                            </EvaButton>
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
                                        <EvaInput value={roleRow.name} onChange={(e) => updateRoleRow(rowIndex, 'name', e.target.value)} placeholder="Role name" />
                                        <EvaInput value={roleRow.description} onChange={(e) => updateRoleRow(rowIndex, 'description', e.target.value)} placeholder="Role description" />
                                        <EvaButton type="button" size="icon" variant="emergency" onClick={() => removeRoleRow(rowIndex)} aria-label="Remove role row">
                                            <Trash2 />
                                        </EvaButton>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}

            <EvaDialogFooter className="pt-2">
                <EvaButton type="button" variant="monolith" onClick={onClose}>
                    Cancel
                </EvaButton>
                <EvaButton type="submit" variant="primary" disabled={form.processing}>
                    {form.processing && <Spinner data-icon="inline-start" />}
                    Submit
                </EvaButton>
            </EvaDialogFooter>
        </form>
    );
}

export function ApplicationFormModal({ open, client, allowBasicMode = false, fromPortal = false, onClose }: ApplicationFormModalProps) {
    const isEditing = client !== null;

    return (
        <EvaDialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
            <EvaDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <EvaDialogHeader>
                    <EvaDialogTitle className="uppercase">{isEditing ? 'Edit Application' : 'Add Application'}</EvaDialogTitle>
                    <EvaDialogDescription>{isEditing ? 'Update SSO client settings and callback URLs.' : 'Register a new website or OAuth2 client application.'}</EvaDialogDescription>
                </EvaDialogHeader>

                {open && <ApplicationFormBody key={client?.id ?? 'create'} client={client} allowBasicMode={allowBasicMode} fromPortal={fromPortal} onClose={onClose} />}
            </EvaDialogContent>
        </EvaDialog>
    );
}
