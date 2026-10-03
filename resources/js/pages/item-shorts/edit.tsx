import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { Form } from '@inertiajs/react';
import { update } from '@/actions/App/Http/Controllers/ItemShortController';
import { index as masterIndex } from '@/actions/App/Http/Controllers/MasterUrlController';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeftIcon, LinkIcon, RefreshCwIcon } from 'lucide-react';

type MasterUrlOption = {
    id: number;
    original_name: string;
    original_url: string;
};

type ItemShort = {
    id: number;
    master_url_id: number;
    short_name: string;
    short_url: string;
    short_token: string;
    allow_method: string[] | null;
    expired_at: string | null;
};

type Props = {
    itemShort: ItemShort;
    masterUrls: MasterUrlOption[];
};

const ALL_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function generateToken(length = 40): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function toDatetimeLocal(dateString: string | null): string {
    if (!dateString) return '';
    const d = new Date(dateString);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
}

export default function ItemShortEdit({ itemShort, masterUrls }: Props) {
    const [allowedMethods, setAllowedMethods] = useState<string[]>(
        itemShort.allow_method && itemShort.allow_method.length > 0
            ? itemShort.allow_method
            : ALL_METHODS
    );

    const toggleMethod = (method: string) => {
        setAllowedMethods((prev) =>
            prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
        );
    };

    return (
        <>
            <Head title={`Edit: ${itemShort.short_name}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="sm" asChild>
                        <Link href={masterIndex().url}>
                            <ArrowLeftIcon className="mr-1 h-4 w-4" />
                            Kembali
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Edit Short URL Item</h1>
                        <p className="text-muted-foreground mt-0.5 text-sm">{itemShort.short_name}</p>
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
                                    <select
                                        id="master_url_id"
                                        name="master_url_id"
                                        defaultValue={itemShort.master_url_id}
                                        className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus:ring-ring flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        required
                                    >
                                        {masterUrls.map((master) => (
                                            <option key={master.id} value={master.id}>
                                                {master.original_name} ({master.original_url})
                                            </option>
                                        ))}
                                    </select>
                                    {errors.master_url_id && <p className="text-destructive text-sm">{errors.master_url_id}</p>}
                                </div>

                                {/* Short Name */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="short_name">Nama Short URL Item</Label>
                                    <Input
                                        id="short_name"
                                        name="short_name"
                                        defaultValue={itemShort.short_name}
                                        autoFocus
                                    />
                                    {errors.short_name && <p className="text-destructive text-sm">{errors.short_name}</p>}
                                </div>

                                {/* Short URL (Code) */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="short_url">Short Code / Path Gateway</Label>
                                    <Input
                                        id="short_url"
                                        name="short_url"
                                        defaultValue={itemShort.short_url}
                                        pattern="[a-zA-Z0-9_-]+"
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Path saat ini: <code className="bg-muted rounded px-1">/{itemShort.short_url}</code>
                                    </p>
                                    {errors.short_url && <p className="text-destructive text-sm">{errors.short_url}</p>}
                                </div>

                                {/* Allowed Methods (allow_method array) */}
                                <div className="flex flex-col gap-1.5">
                                    <Label>Metode HTTP yang Diizinkan (allow_method)</Label>
                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {ALL_METHODS.map((m) => (
                                            <label
                                                key={m}
                                                className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors flex items-center gap-1.5 select-none ${
                                                    allowedMethods.includes(m)
                                                        ? 'border-primary bg-primary/10 text-primary font-bold'
                                                        : 'border-muted bg-muted/30 text-muted-foreground hover:border-muted-foreground/40'
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    name="allow_method[]"
                                                    value={m}
                                                    checked={allowedMethods.includes(m)}
                                                    onChange={() => toggleMethod(m)}
                                                    className="sr-only"
                                                />
                                                <span>{m}</span>
                                            </label>
                                        ))}
                                    </div>
                                    <p className="text-muted-foreground text-xs">
                                        Klien hanya dapat memanggil gateway menggunakan metode HTTP yang dipilih.
                                    </p>
                                    {errors.allow_method && <p className="text-destructive text-sm">{errors.allow_method}</p>}
                                </div>

                                {/* Short Token */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="short_token">Client Token (short_token)</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="short_token"
                                            name="short_token"
                                            defaultValue={itemShort.short_token}
                                            className="font-mono text-sm"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            title="Generate token baru"
                                            onClick={() => {
                                                const input = document.getElementById('short_token') as HTMLInputElement;
                                                if (input) input.value = generateToken();
                                            }}
                                        >
                                            <RefreshCwIcon className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <p className="text-muted-foreground text-xs">
                                        Token ini digunakan pemanggil sebagai <code className="bg-muted rounded px-1">Authorization: Bearer &lt;token&gt;</code>
                                    </p>
                                    {errors.short_token && <p className="text-destructive text-sm">{errors.short_token}</p>}
                                </div>

                                {/* Expired At */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="expired_at">Tanggal Kadaluarsa (opsional)</Label>
                                    <Input
                                        id="expired_at"
                                        name="expired_at"
                                        type="datetime-local"
                                        defaultValue={toDatetimeLocal(itemShort.expired_at)}
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Kosongkan jika tidak ada batas waktu kadaluarsa.
                                    </p>
                                    {errors.expired_at && <p className="text-destructive text-sm">{errors.expired_at}</p>}
                                </div>

                                {/* Actions */}
                                <div className="flex gap-3 pt-2">
                                    <Button type="submit" disabled={processing}>
                                        <LinkIcon className="mr-2 h-4 w-4" />
                                        {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                    </Button>
                                    <Button variant="outline" asChild>
                                        <Link href={masterIndex().url}>Batal</Link>
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Form>
                </div>
            </div>
        </>
    );
}

ItemShortEdit.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Master & Short URLs', href: masterIndex().url },
        { title: 'Edit Short Item', href: '#' },
    ],
};
