import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import { store, update } from '@/actions/App/Http/Controllers/SsoApiKeyController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import type { ApiKeyRow, ProviderOption } from './types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingKey: ApiKeyRow | null;
    providers: ProviderOption[];
    internalResources: string[];
};

export function ApiKeyFormModal({ open, onOpenChange, editingKey, providers, internalResources }: Props) {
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editingKey]);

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

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
                <DialogHeader>
                    <DialogTitle className="uppercase">{editingKey ? 'Edit API Key' : 'Add API Key'}</DialogTitle>
                    <DialogDescription>Configure API key credentials, provider scope, rate limit, allowed IPs, and route permissions.</DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 pt-2 lg:grid-cols-[1.4fr_1fr]">
                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                        {editingKey && (
                            <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                                <Label htmlFor="api-key-id">Id</Label>
                                <Input id="api-key-id" value={editingKey.uuid} disabled className="font-mono" />
                            </div>
                        )}

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
                            <Label htmlFor="api-key-name">
                                Name <span className="text-destructive">*</span>
                            </Label>
                            <div className="flex flex-col gap-1">
                                <Input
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
                                    <Checkbox checked={form.data.regenerate_key} onCheckedChange={(checked) => form.setData('regenerate_key', Boolean(checked))} />
                                    <span>Regenerate key</span>
                                </label>
                            </div>
                        )}

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                            <Label htmlFor="api-key-provider" className="sm:pt-2.5">
                                Provider
                            </Label>
                            <div className="flex flex-col gap-1.5">
                                <Input
                                    id="api-key-provider"
                                    value={form.data.provider}
                                    onChange={(e) => form.setData('provider', e.target.value)}
                                    placeholder="Client Id or UUID (leave empty for internal)"
                                    className="font-mono"
                                    aria-invalid={Boolean(form.errors.provider)}
                                />
                                {providers.length > 0 && (
                                    <Select value={form.data.provider || '__none__'} onValueChange={(value) => form.setData('provider', value === '__none__' ? '' : value)}>
                                        <SelectTrigger className="text-xs">
                                            <SelectValue placeholder="Pick registered SSO application..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                <SelectItem value="__none__">Internal API Resources (none)</SelectItem>
                                                {providers.map((p) => (
                                                    <SelectItem key={p.id} value={p.id}>
                                                        {p.name} ({p.id})
                                                    </SelectItem>
                                                ))}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                )}
                                <p className="text-xs text-muted-foreground">Recommended: Use a Client Id or UUID format. Leave empty for internal API resources.</p>
                                <InputError message={form.errors.provider} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                            <Label htmlFor="api-key-rate-limit" className="sm:pt-2.5">
                                Rate limit
                            </Label>
                            <div className="flex flex-col gap-1">
                                <Input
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
                                <textarea
                                    id="api-key-allowed-ips"
                                    rows={3}
                                    value={form.data.allowed_ips}
                                    onChange={(e) => form.setData('allowed_ips', e.target.value)}
                                    placeholder="0.0.0.0/0"
                                    required
                                    aria-invalid={Boolean(form.errors.allowed_ips)}
                                    className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 font-mono text-sm shadow-xs placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                                />
                                <InputError message={form.errors.allowed_ips} />
                            </div>
                        </div>

                        <div className="grid items-start gap-2 sm:grid-cols-[160px_1fr]">
                            <Label htmlFor="api-key-permissions" className="sm:pt-2.5">
                                Permissions <span className="text-destructive">*</span>
                            </Label>
                            <div className="flex flex-col gap-1">
                                <textarea
                                    id="api-key-permissions"
                                    rows={5}
                                    value={form.data.permissions}
                                    onChange={(e) => form.setData('permissions', e.target.value)}
                                    placeholder="GET:/api/jadwal-kuliah"
                                    required
                                    aria-invalid={Boolean(form.errors.permissions)}
                                    className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 font-mono text-sm shadow-xs placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                                />
                                <InputError message={form.errors.permissions} />
                            </div>
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Spinner data-icon="inline-start" />}
                                Submit
                            </Button>
                        </DialogFooter>
                    </form>

                    <div className="flex flex-col gap-4">
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm">Allowed IP Addresses Format</CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-2 text-xs text-muted-foreground">
                                <p>
                                    Enter each IP address or CIDR range on a new line. Use <code className="font-mono text-destructive">0.0.0.0/0</code> to allow access from all networks. Example:
                                </p>
                                <pre className="rounded-md bg-muted p-3 font-mono text-xs text-foreground">{`192.168.1.10\n10.10.1.0/24`}</pre>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm">Permissions Format</CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-2 text-xs text-muted-foreground">
                                <p>Enter each permission on a new line using HTTP_METHOD:/path format. Example:</p>
                                <pre className="rounded-md bg-muted p-3 font-mono text-xs text-foreground">
                                    {`GET:/api/resources\nPOST:/api/resources\nGET:/api/resources/{resourceId}\nPUT:/api/resources/{resourceId}\nDELETE:/api/resources/{resourceId}`}
                                </pre>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm">List of Internal API Resources</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs text-foreground">{internalResources.join('\n')}</pre>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
