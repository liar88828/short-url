import { Head, Link } from '@inertiajs/react';
import { Form } from '@inertiajs/react';
import { store, index } from '@/actions/App/Http/Controllers/MasterUrlController';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeftIcon, RefreshCwIcon } from 'lucide-react';

function generateToken(length = 40): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export default function ShortUrlCreate() {
    return (
        <>
            <Head title="Tambah Short URL" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="sm" asChild>
                        <Link href={index().url}>
                            <ArrowLeftIcon className="mr-1 h-4 w-4" />
                            Kembali
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Tambah Short URL</h1>
                        <p className="text-muted-foreground mt-0.5 text-sm">
                            Buat gateway baru antara Sistem Magang dan Sistem Rahasia
                        </p>
                    </div>
                </div>

                {/* Form Card */}
                <div className="max-w-2xl rounded-xl border p-6">
                    <Form action={store().url} method="post">
                        {({ errors, processing }) => (
                            <div className="flex flex-col gap-5">
                                {/* Name */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="name">Nama</Label>
                                    <Input
                                        id="name"
                                        name="name"
                                        placeholder="Contoh: API Magang ke Backend Rahasia"
                                        autoFocus
                                    />
                                    {errors.name && <p className="text-destructive text-sm">{errors.name}</p>}
                                </div>

                                {/* Short Code */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="short_code">Short Code</Label>
                                    <Input
                                        id="short_code"
                                        name="short_code"
                                        placeholder="Contoh: magang-api"
                                        pattern="[a-zA-Z0-9_-]+"
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Hanya huruf, angka, dash (-), dan underscore (_). Akan menjadi: <code className="bg-muted rounded px-1">/{'{short_code}'}</code>
                                    </p>
                                    {errors.short_code && <p className="text-destructive text-sm">{errors.short_code}</p>}
                                </div>

                                {/* Original URL */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="original_url">Original URL (Sistem Rahasia)</Label>
                                    <Input
                                        id="original_url"
                                        name="original_url"
                                        type="url"
                                        placeholder="https://api.sistem-rahasia.com/endpoint"
                                    />
                                    {errors.original_url && <p className="text-destructive text-sm">{errors.original_url}</p>}
                                </div>

                                {/* URL Token */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="url_token">URL Token (dari Sistem Magang)</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="url_token"
                                            name="url_token"
                                            placeholder="Token yang diberikan ke Sistem Magang"
                                            defaultValue={generateToken()}
                                            className="font-mono text-sm"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            title="Generate token baru"
                                            onClick={() => {
                                                const input = document.getElementById('url_token') as HTMLInputElement;
                                                if (input) input.value = generateToken();
                                            }}
                                        >
                                            <RefreshCwIcon className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <p className="text-muted-foreground text-xs">
                                        Token ini digunakan oleh Sistem Magang sebagai <code className="bg-muted rounded px-1">Authorization: Bearer &lt;token&gt;</code>
                                    </p>
                                    {errors.url_token && <p className="text-destructive text-sm">{errors.url_token}</p>}
                                </div>

                                {/* API Token */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="api_token">API Token (ke Sistem Rahasia)</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="api_token"
                                            name="api_token"
                                            placeholder="Token yang dikirim ke Sistem Rahasia"
                                            className="font-mono text-sm"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            title="Generate token baru"
                                            onClick={() => {
                                                const input = document.getElementById('api_token') as HTMLInputElement;
                                                if (input) input.value = generateToken();
                                            }}
                                        >
                                            <RefreshCwIcon className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <p className="text-muted-foreground text-xs">
                                        Token ini dikirim ke Sistem Rahasia sebagai <code className="bg-muted rounded px-1">Authorization: Bearer &lt;token&gt;</code>
                                    </p>
                                    {errors.api_token && <p className="text-destructive text-sm">{errors.api_token}</p>}
                                </div>

                                {/* Expired At */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="expired_at">Tanggal Kadaluarsa (opsional)</Label>
                                    <Input
                                        id="expired_at"
                                        name="expired_at"
                                        type="datetime-local"
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Kosongkan jika tidak ada batas waktu.
                                    </p>
                                    {errors.expired_at && <p className="text-destructive text-sm">{errors.expired_at}</p>}
                                </div>

                                {/* Actions */}
                                <div className="flex gap-3 pt-2">
                                    <Button type="submit" disabled={processing}>
                                        {processing ? 'Menyimpan...' : 'Simpan'}
                                    </Button>
                                    <Button variant="outline" asChild>
                                        <Link href={index().url}>Batal</Link>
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

ShortUrlCreate.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Short URLs', href: index().url },
        { title: 'Tambah', href: '#' },
    ],
};
