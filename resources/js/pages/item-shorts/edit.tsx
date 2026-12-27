import { useState } from 'react';
import { Form, Head, Link } from '@inertiajs/react';
import ItemShortController, { update } from '@/actions/App/Http/Controllers/ItemShortController';
import { index as masterIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { dashboard } from '@/routes';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaInput } from '@/components/evangelion/input';
import { EvaSelect, EvaSelectContent, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { Label } from '@/components/ui/label';
import { ArrowLeftIcon, LinkIcon, RefreshCwIcon } from 'lucide-react';
import { toDatetimeLocal } from '@/lib/formater';
import { generateToken } from '@/lib/generateToken';
import { ALL_METHODS } from '@/lib/constant';
import type { MasterUrlOption } from '@/types';

export type ItemShort = {
    id: number;
    master_url_id: number;
    short_name: string;
    short_url: string;
    short_token: string;
    allow_method: string[] | null;
    expired_at: string | null;
};

type ItemShortEditProps = {
    itemShort: ItemShort;
    masterUrls: MasterUrlOption[];
};

export default function ItemShortEdit({ itemShort, masterUrls }: ItemShortEditProps) {
    const [allowedMethods, setAllowedMethods] = useState<string[]>(itemShort.allow_method && itemShort.allow_method.length > 0 ? itemShort.allow_method : ALL_METHODS);

    const toggleMethod = (method: string) => {
        setAllowedMethods((prev) => (prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]));
    };

    return (
        <>
            <Head title={`Edit: ${itemShort.short_name}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <EvaButton variant="monolith" size="sm" asChild>
                        <Link href={masterIndex().url}>
                            <ArrowLeftIcon className="mr-1 h-4 w-4" />
                            Kembali
                        </Link>
                    </EvaButton>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Edit Short URL Item</h1>
                        <p className="mt-0.5 text-sm text-muted-foreground">{itemShort.short_name}</p>
                    </div>
                </div>

                {/* Form Card */}
                <div className="max-w-2xl rounded-xl border bg-card p-6 shadow-sm">
                    <Form action={update(itemShort.id).url} method="put">
                        {({ errors, processing }) => (
                            <div className="flex flex-col gap-5">
                                {/* Master URL Selector */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="master_url_id">Master URL Target</Label>
                                    <EvaSelect name="master_url_id" defaultValue={String(itemShort.master_url_id)} required>
                                        <EvaSelectTrigger id="master_url_id">
                                            <EvaSelectValue />
                                        </EvaSelectTrigger>
                                        <EvaSelectContent>
                                            {masterUrls.map((master) => (
                                                <EvaSelectItem key={master.id} value={String(master.id)}>
                                                    {master.original_name} ({master.original_url})
                                                </EvaSelectItem>
                                            ))}
                                        </EvaSelectContent>
                                    </EvaSelect>
                                    {errors.master_url_id && <p className="text-sm text-destructive">{errors.master_url_id}</p>}
                                </div>

                                {/* Short Name */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="short_name">Nama Short URL Item</Label>
                                    <EvaInput id="short_name" name="short_name" defaultValue={itemShort.short_name} autoFocus />
                                    {errors.short_name && <p className="text-sm text-destructive">{errors.short_name}</p>}
                                </div>

                                {/* Short URL (Code) */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="short_url">Short Code / Path Gateway</Label>
                                    <EvaInput id="short_url" name="short_url" defaultValue={itemShort.short_url} pattern="[a-zA-Z0-9_-]+" />
                                    <p className="text-xs text-muted-foreground">
                                        Path saat ini: <code className="rounded bg-muted px-1">/{itemShort.short_url}</code>
                                    </p>
                                    {errors.short_url && <p className="text-sm text-destructive">{errors.short_url}</p>}
                                </div>

                                {/* Allowed Methods (allow_method array) */}
                                <div className="flex flex-col gap-1.5">
                                    <Label>Metode HTTP yang Diizinkan (allow_method)</Label>
                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {ALL_METHODS.map((m) => (
                                            <label
                                                key={m}
                                                className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors select-none ${
                                                    allowedMethods.includes(m)
                                                        ? 'border-primary bg-primary/10 font-bold text-primary'
                                                        : 'border-muted bg-muted/30 text-muted-foreground hover:border-muted-foreground/40'
                                                }`}
                                            >
                                                <EvaCheckbox checked={allowedMethods.includes(m)} onCheckedChange={() => toggleMethod(m)} />
                                                {allowedMethods.includes(m) && <input type="hidden" name="allow_method[]" value={m} />}
                                                <span>{m}</span>
                                            </label>
                                        ))}
                                    </div>
                                    <p className="text-xs text-muted-foreground">Klien hanya dapat memanggil gateway menggunakan metode HTTP yang dipilih.</p>
                                    {errors.allow_method && <p className="text-sm text-destructive">{errors.allow_method}</p>}
                                </div>

                                {/* Short Token */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="short_token">Client Token (short_token)</Label>
                                    <div className="flex gap-2">
                                        <EvaInput id="short_token" name="short_token" defaultValue={itemShort.short_token} className="font-mono text-sm" />
                                        <EvaButton
                                            type="button"
                                            variant="monolith"
                                            size="icon"
                                            title="Generate token baru"
                                            onClick={() => {
                                                const input = document.getElementById('short_token') as HTMLInputElement;

                                                if (input) input.value = generateToken();
                                            }}
                                        >
                                            <RefreshCwIcon className="h-4 w-4" />
                                        </EvaButton>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Token ini digunakan pemanggil sebagai <code className="rounded bg-muted px-1">Authorization: Bearer &lt;token&gt;</code>
                                    </p>
                                    {errors.short_token && <p className="text-sm text-destructive">{errors.short_token}</p>}
                                </div>

                                {/* Expired At */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="expired_at">Tanggal Kadaluarsa (opsional)</Label>
                                    <EvaInput id="expired_at" name="expired_at" type="datetime-local" defaultValue={toDatetimeLocal(itemShort.expired_at)} />
                                    <p className="text-xs text-muted-foreground">Kosongkan jika tidak ada batas waktu kadaluarsa.</p>
                                    {errors.expired_at && <p className="text-sm text-destructive">{errors.expired_at}</p>}
                                </div>

                                {/* Actions */}
                                <div className="flex gap-3 pt-2">
                                    <EvaButton type="submit" variant="primary" disabled={processing}>
                                        <LinkIcon className="mr-2 h-4 w-4" />
                                        {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                    </EvaButton>
                                    <EvaButton variant="monolith" asChild>
                                        <Link href={masterIndex().url}>Batal</Link>
                                    </EvaButton>
                                </div>
                            </div>
                        )}
                    </Form>
                </div>
            </div>
        </>
    );
}

ItemShortEdit.layout = ({ itemShort }: { itemShort: ItemShort }) => ({
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Master & Short URLs', href: masterIndex().url },
        { title: 'Edit Short Item', href: ItemShortController.edit(itemShort.id).url },
    ],
});
