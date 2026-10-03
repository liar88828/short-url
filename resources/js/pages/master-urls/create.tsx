import { Head, Link } from '@inertiajs/react';
import { Form } from '@inertiajs/react';
import { store, index } from '@/actions/App/Http/Controllers/MasterUrlController';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeftIcon, RefreshCwIcon, ServerIcon } from 'lucide-react';

function generateToken(length = 40): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export default function MasterUrlCreate() {
    return (
        <>
            <Head title="Tambah Master URL" />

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
                        <h1 className="text-2xl font-bold tracking-tight">Tambah Master URL</h1>
                        <p className="text-muted-foreground mt-0.5 text-sm">
                            Daftarkan target backend / sistem rahasia tujuan
                        </p>
                    </div>
                </div>

                {/* Form Card */}
                <div className="max-w-2xl rounded-xl border bg-card p-6 shadow-sm">
                    <Form action={store().url} method="post">
                        {({ errors, processing }) => (
                            <div className="flex flex-col gap-5">
                                {/* Original Name */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="original_name">Nama Master URL (Target)</Label>
                                    <Input
                                        id="original_name"
                                        name="original_name"
                                        placeholder="Contoh: Backend Sistem Keuangan Rahasia"
                                        autoFocus
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Nama atau deskripsi sistem target backend yang akan menerima request.
                                    </p>
                                    {errors.original_name && <p className="text-destructive text-sm">{errors.original_name}</p>}
                                </div>

                                {/* Original URL */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="original_url">Original URL (Target API Endpoint)</Label>
                                    <Input
                                        id="original_url"
                                        name="original_url"
                                        type="url"
                                        placeholder="https://api.internal-keuangan.com/v1"
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        URL backend asli yang akan diteruskan oleh API Gateway.
                                    </p>
                                    {errors.original_url && <p className="text-destructive text-sm">{errors.original_url}</p>}
                                </div>

                                {/* Original Token */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="original_token">Original Token (Secret Authorization Token)</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="original_token"
                                            name="original_token"
                                            placeholder="Token rahasia backend asli"
                                            defaultValue={generateToken()}
                                            className="font-mono text-sm"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            title="Generate token baru"
                                            onClick={() => {
                                                const input = document.getElementById('original_token') as HTMLInputElement;
                                                if (input) input.value = generateToken();
                                            }}
                                        >
                                            <RefreshCwIcon className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <p className="text-muted-foreground text-xs">
                                        Token ini dikirim ke server asli sebagai <code className="bg-muted rounded px-1">Authorization: Bearer &lt;original_token&gt;</code>
                                    </p>
                                    {errors.original_token && <p className="text-destructive text-sm">{errors.original_token}</p>}
                                </div>

                                {/* Actions */}
                                <div className="flex gap-3 pt-2">
                                    <Button type="submit" disabled={processing}>
                                        <ServerIcon className="mr-2 h-4 w-4" />
                                        {processing ? 'Menyimpan...' : 'Simpan Master URL'}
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

MasterUrlCreate.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Master & Short URLs', href: index().url },
        { title: 'Tambah Master', href: '#' },
    ],
};
