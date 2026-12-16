import { useEffect, useMemo, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { store, update } from '@/actions/App/Http/Controllers/SsoApiKeyController';
import InputError from '@/components/input-error';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCard, EvaCardContent, EvaCardHeader, EvaCardTitle } from '@/components/evangelion/card';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput, EvaTextarea } from '@/components/evangelion/input';
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@/components/ui/combobox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type { ApiKeyRow, ProviderOption } from './types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingKey: ApiKeyRow | null;
    providers: ProviderOption[];
    internalResources: string[];
};

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', '*'] as const;

export function ApiKeyFormModal({ open, onOpenChange, editingKey, providers, internalResources }: Props) {
    const [permMethod, setPermMethod] = useState('GET');
    const [permPath, setPermPath] = useState('');
    const providerItems = useMemo<ProviderOption[]>(() => {
        const base: ProviderOption[] = [{ id: '', name: 'Internal API Resources (none)' }, ...providers];

        if (editingKey?.provider && !providers.some((p) => p.id === editingKey.provider)) {
            base.push({ id: editingKey.provider, name: editingKey.provider });
        }

        return base;
    }, [providers, editingKey?.provider]);
    const form = useForm({
        name: '',
        regenerate_key: false,
        provider: '',
        rate_limit: 60,
        allowed_ips: '0.0.0.0/0',
        permissions: '',
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingKey) {
            form.setData({
                name: editingKey.name,
                regenerate_key: false,
                provider: editingKey.provider ?? '',
                rate_limit: editingKey.rate_limit,
                allowed_ips: editingKey.allowed_ips.join('\n'),
                permissions: editingKey.permissions.join('\n'),
            });
        } else {
            form.setData({
                name: '',
                regenerate_key: false,
                provider: '',
                rate_limit: 60,
                allowed_ips: '0.0.0.0/0',
                permissions: 'GET:/api/v1/users',
            });
        }

        form.clearErrors();
        setPermMethod('GET');
        setPermPath('');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingKey]);

    const handleAddPermission = () => {
        const trimmedPath = permPath.trim();

        if (!trimmedPath) {
            return;
        }

        const normalizedPath = trimmedPath.startsWith('/') ? trimmedPath : `/${trimmedPath}`;
        const entry = `${permMethod}:${normalizedPath}`;
        const existing = form.data.permissions
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean);

        if (!existing.includes(entry)) {
            form.setData('permissions', [...existing, entry].join('\n'));
        }

        setPermPath('');
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingKey) {
            form.patch(update(editingKey.id).url, {
                preserveScroll: true,
                onSuccess: () => {
                    onOpenChange(false);
                    toast.success('API key updated.');
                },
            });

            return;
        }

        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                toast.success('API key created.');
            },
        });
    };

    const selectedProviderItem = useMemo(() => providerItems.find((p) => p.id === form.data.provider) ?? null, [providerItems, form.data.provider]);

    return (
        <EvaDialog open={open} onOpenChange={onOpenChange}>
            <EvaDialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
                <EvaDialogHeader>
                    <EvaDialogTitle className="uppercase">{editingKey ? 'Edit API Key' : 'Add API Key'}</EvaDialogTitle>
                    <EvaDialogDescription>Configure API key credentials, provider scope, rate limit, allowed IPs, and route permissions.</EvaDialogDescription>
                </EvaDialogHeader>

                <div className="grid gap-6 pt-2 lg:grid-cols-[1.4fr_1fr]">
                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                        {editingKey && (
                            <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                                <Label htmlFor="api-key-id">Id</Label>
                                <EvaInput id="api-key-id" value={editingKey.uuid} disabled className="font-mono" />
                            </div>
                        )}

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="api-key-name">
                                Name <span className="text-destructive">*</span>
                            </Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="api-key-name"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    placeholder="e.g. API SIKADU LOKAL"
                                    aria-invalid={Boolean(form.errors.name)}
                                    required
                                />
                                <InputError message={form.errors.name} />
                            </div>
                        </div>

                        {editingKey && (
                            <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                                <span className="hidden sm:block" />
                                <label className="flex cursor-pointer items-center gap-2 text-sm">
                                    <EvaCheckbox checked={form.data.regenerate_key} onCheckedChange={(checked) => form.setData('regenerate_key', Boolean(checked))} />
                                    <span>Regenerate key</span>
                                </label>
                            </div>
                        )}

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                            <Label htmlFor="api-key-provider" className="sm:pt-2.5">
                                Provider
                            </Label>
                            <div className="flex flex-col gap-1.5">
                                <Combobox<ProviderOption>
                                    items={providerItems}
                                    value={selectedProviderItem}
                                    itemToStringLabel={(item) => (item.id ? `${item.name} (${item.id})` : item.name)}
                                    itemToStringValue={(item) => item.id}
                                    onValueChange={(item) => form.setData('provider', item ? item.id : '')}
                                >
                                    <ComboboxInput
                                        id="api-key-provider"
                                        showClear={Boolean(form.data.provider)}
                                        placeholder="Search & pick SSO application (leave empty for internal)..."
                                        aria-label="Search and pick SSO application"
                                        aria-invalid={Boolean(form.errors.provider)}
                                        className="w-full rounded-none border-[var(--eu-border)] bg-[var(--eu-bg)] font-mono text-xs text-[var(--eu-ink)]"
                                    />
                                    <ComboboxContent className="pointer-events-auto rounded-none border-[var(--eu-accent)] bg-[var(--eu-surface)] text-[var(--eu-ink)]">
                                        <ComboboxEmpty>No SSO application found.</ComboboxEmpty>
                                        <ComboboxList>
                                            {(p: ProviderOption) => (
                                                <ComboboxItem key={p.id || '__none__'} value={p} className="rounded-none font-mono text-xs">
                                                    {p.id ? `${p.name} (${p.id})` : p.name}
                                                </ComboboxItem>
                                            )}
                                        </ComboboxList>
                                    </ComboboxContent>
                                </Combobox>
                                <p className="text-xs text-muted-foreground">Recommended: Use a Client Id or UUID format. Leave empty for internal API resources.</p>
                                <InputError message={form.errors.provider} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                            <Label htmlFor="api-key-rate-limit" className="sm:pt-2.5">
                                Rate limit
                            </Label>
                            <div className="flex flex-col gap-1">
                                <EvaInput
                                    id="api-key-rate-limit"
                                    type="number"
                                    min={1}
                                    max={1000000}
                                    value={form.data.rate_limit}
                                    onChange={(e) => form.setData('rate_limit', Number.parseInt(e.target.value, 10) || 60)}
                                    aria-invalid={Boolean(form.errors.rate_limit)}
                                    required
                                />
                                <p className="text-xs text-muted-foreground">Default: 60 requests per minute</p>
                                <InputError message={form.errors.rate_limit} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                            <Label htmlFor="api-key-allowed-ips" className="sm:pt-2.5">
                                Allowed IP Addresses <span className="text-destructive">*</span>
                            </Label>
                            <div className="flex flex-col gap-1">
                                <EvaTextarea
                                    id="api-key-allowed-ips"
                                    rows={3}
                                    value={form.data.allowed_ips}
                                    onChange={(e) => form.setData('allowed_ips', e.target.value)}
                                    placeholder="0.0.0.0/0"
                                    required
                                    aria-invalid={Boolean(form.errors.allowed_ips)}
                                    className="font-mono text-sm"
                                />
                                <InputError message={form.errors.allowed_ips} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                            <Label htmlFor="api-key-permissions" className="sm:pt-2.5">
                                Permissions <span className="text-destructive">*</span>
                            </Label>
                            <div className="flex flex-col gap-2">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                    <div className="w-full sm:w-28">
                                        <Combobox<string> items={[...HTTP_METHODS]} value={permMethod} onValueChange={(value) => setPermMethod(value || 'GET')}>
                                            <ComboboxInput
                                                aria-label="HTTP Method"
                                                placeholder="GET"
                                                className="w-full rounded-none border-[var(--eu-border)] bg-[var(--eu-bg)] font-mono text-xs text-[var(--eu-ink)]"
                                            />
                                            <ComboboxContent className="pointer-events-auto rounded-none border-[var(--eu-accent)] bg-[var(--eu-surface)] text-[var(--eu-ink)]">
                                                <ComboboxEmpty>No method found.</ComboboxEmpty>
                                                <ComboboxList>
                                                    {(method: string) => (
                                                        <ComboboxItem key={method} value={method} className="rounded-none font-mono text-xs">
                                                            {method}
                                                        </ComboboxItem>
                                                    )}
                                                </ComboboxList>
                                            </ComboboxContent>
                                        </Combobox>
                                    </div>

                                    <EvaInput
                                        value={permPath}
                                        onChange={(e) => setPermPath(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleAddPermission();
                                            }
                                        }}
                                        placeholder="/api/v1/users"
                                        aria-label="Permission endpoint path"
                                        className="flex-1 font-mono text-xs"
                                    />

                                    <EvaButton type="button" variant="monolith" onClick={handleAddPermission} disabled={!permPath.trim()} className="shrink-0">
                                        <Plus className="mr-1 size-3.5" />
                                        Add
                                    </EvaButton>
                                </div>

                                <EvaTextarea
                                    id="api-key-permissions"
                                    rows={5}
                                    value={form.data.permissions}
                                    onChange={(e) => form.setData('permissions', e.target.value)}
                                    placeholder="GET:/api/jadwal-kuliah"
                                    required
                                    aria-invalid={Boolean(form.errors.permissions)}
                                    className="font-mono text-sm"
                                />
                                <InputError message={form.errors.permissions} />
                            </div>
                        </div>

                        <EvaDialogFooter className="pt-2">
                            <EvaButton type="button" variant="monolith" onClick={() => onOpenChange(false)}>
                                Cancel
                            </EvaButton>
                            <EvaButton type="submit" variant="primary" disabled={form.processing}>
                                {form.processing && <Spinner data-icon="inline-start" />}
                                Submit
                            </EvaButton>
                        </EvaDialogFooter>
                    </form>

                    <div className="flex flex-col gap-4">
                        <EvaCard>
                            <EvaCardHeader className="pb-2">
                                <EvaCardTitle className="text-sm">Allowed IP Addresses Format</EvaCardTitle>
                            </EvaCardHeader>
                            <EvaCardContent className="flex flex-col gap-2 text-xs text-muted-foreground">
                                <p>
                                    Enter each IP address or CIDR range on a new line. Use <code className="font-mono text-destructive">0.0.0.0/0</code> to allow access from all networks. Example:
                                </p>
                                <pre className="rounded-md bg-muted p-3 font-mono text-xs text-foreground">{`192.168.1.10\n10.10.1.0/24`}</pre>
                            </EvaCardContent>
                        </EvaCard>

                        <EvaCard>
                            <EvaCardHeader className="pb-2">
                                <EvaCardTitle className="text-sm">Permissions Format</EvaCardTitle>
                            </EvaCardHeader>
                            <EvaCardContent className="flex flex-col gap-2 text-xs text-muted-foreground">
                                <p>Enter each permission on a new line using HTTP_METHOD:/path format. Example:</p>
                                <pre className="rounded-md bg-muted p-3 font-mono text-xs text-foreground">
                                    {`GET:/api/resources\nPOST:/api/resources\nGET:/api/resources/{resourceId}\nPUT:/api/resources/{resourceId}\nDELETE:/api/resources/{resourceId}`}
                                </pre>
                            </EvaCardContent>
                        </EvaCard>

                        <EvaCard>
                            <EvaCardHeader className="pb-2">
                                <EvaCardTitle className="text-sm">List of Internal API Resources</EvaCardTitle>
                            </EvaCardHeader>
                            <EvaCardContent>
                                <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs text-foreground">{internalResources.join('\n')}</pre>
                            </EvaCardContent>
                        </EvaCard>
                    </div>
                </div>
            </EvaDialogContent>
        </EvaDialog>
    );
}
