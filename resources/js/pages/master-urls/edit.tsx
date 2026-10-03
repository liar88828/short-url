import { Form, Head, Link } from '@inertiajs/react';
import {
    index,
    update,
} from '@/actions/App/Http/Controllers/MasterUrlController';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeftIcon, RefreshCwIcon, ServerIcon } from 'lucide-react';
import { generateToken } from '@/lib/generateToken';
import { MasterUrlOption } from '@/types';

type Props = {
    masterUrl: MasterUrlOption;
};

export default function MasterUrlEdit({ masterUrl }: Props) {
    return (
        <>
            <Head title={`Edit: ${masterUrl.original_name}`} />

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
                        <h1 className="text-2xl font-bold tracking-tight">
                            Edit Master URL
                        </h1>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                            {masterUrl.original_name}
                        </p>
                    </div>
                </div>

                {/* Form Card */}
                <div className="max-w-2xl rounded-xl border bg-card p-6 shadow-sm">
                    <Form action={update(masterUrl.id).url} method="put">
                        {({ errors, processing }) => (
                            <div className="flex flex-col gap-5">
                                {/* Original Name */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="original_name">
                                        Nama Master URL (Target)
                                    </Label>
                                    <Input
                                        id="original_name"
                                        name="original_name"
                                        defaultValue={masterUrl.original_name}
                                        autoFocus
                                    />
                                    {errors.original_name && (
                                        <p className="text-sm text-destructive">
                                            {errors.original_name}
                                        </p>
                                    )}
                                </div>

                                {/* Original URL */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="original_url">
                                        Original URL (Target API Endpoint)
                                    </Label>
                                    <Input
                                        id="original_url"
                                        name="original_url"
                                        type="url"
                                        defaultValue={masterUrl.original_url}
                                    />
                                    {errors.original_url && (
                                        <p className="text-sm text-destructive">
                                            {errors.original_url}
                                        </p>
                                    )}
                                </div>

                                {/* Original Token */}
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="original_token">
                                        Original Token (Secret Authorization
                                        Token)
                                    </Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="original_token"
                                            name="original_token"
                                            defaultValue={
                                                masterUrl.original_token
                                            }
                                            className="font-mono text-sm"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            title="Generate token baru"
                                            onClick={() => {
                                                const input =
                                                    document.getElementById(
                                                        'original_token',
                                                    ) as HTMLInputElement;
                                                if (input)
                                                    input.value =
                                                        generateToken();
                                            }}
                                        >
                                            <RefreshCwIcon className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Token ini dikirim ke server asli sebagai{' '}
                                        <code className="rounded bg-muted px-1">
                                            Authorization: Bearer
                                            &lt;original_token&gt;
                                        </code>
                                    </p>
                                    {errors.original_token && (
                                        <p className="text-sm text-destructive">
                                            {errors.original_token}
                                        </p>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="flex gap-3 pt-2">
                                    <Button type="submit" disabled={processing}>
                                        <ServerIcon className="mr-2 h-4 w-4" />
                                        {processing
                                            ? 'Menyimpan...'
                                            : 'Simpan Perubahan'}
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

MasterUrlEdit.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Master & Short URLs', href: index().url },
        { title: 'Edit Master', href: '#' },
    ],
};
