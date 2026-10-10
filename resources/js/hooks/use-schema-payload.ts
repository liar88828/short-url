import { router } from '@inertiajs/react';
import { toast } from 'sonner';
import { destroy as destroySchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';

export interface UseSchemaPayloadOptions {
    confirmMessage?: string;
    onSuccess?: () => void;
    onError?: () => void;
}

export function useSchemaPayload() {
    const deleteSchemaPayload = (id: number, options?: UseSchemaPayloadOptions) => {
        const message =
            options?.confirmMessage ??
            'Yakin ingin menghapus Endpoint & Response Schema ini dari database?';

        if (confirm(message)) {
            router.delete(destroySchemaPayload(id).url, {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Endpoint & Response Schema berhasil dihapus.');
                    options?.onSuccess?.();
                },
                onError: () => {
                    toast.error('Gagal menghapus Endpoint & Response Schema.');
                    options?.onError?.();
                },
            });
        }
    };

    return {
        deleteSchemaPayload,
    };
}
