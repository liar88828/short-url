import { router } from '@inertiajs/react';
import { toast } from 'sonner';
import { destroy as masterDestroy } from '@/actions/App/Http/Controllers/MasterUrlController';

export interface UseMasterUrlOptions {
    confirmMessage?: string;
    onSuccess?: () => void;
    onError?: () => void;
}

export function useMasterUrl() {
    const deleteMaster = (id: number, options?: UseMasterUrlOptions) => {
        const message =
            options?.confirmMessage ??
            'Yakin ingin menghapus Master URL ini beserta semua short item terkait?';
        if (confirm(message)) {
            router.delete(masterDestroy(id).url, {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Master URL berhasil dihapus.');
                    options?.onSuccess?.();
                },
                onError: () => {
                    toast.error('Gagal menghapus Master URL.');
                    options?.onError?.();
                },
            });
        }
    };

    return {
        deleteMaster,
    };
}
