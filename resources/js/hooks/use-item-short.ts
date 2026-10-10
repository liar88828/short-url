import { router } from '@inertiajs/react';
import { destroy as itemDestroy } from '@/actions/App/Http/Controllers/ItemShortController';

export interface UseItemShortOptions {
    confirmMessage?: string;
    onSuccess?: () => void;
    onError?: () => void;
}

export function isItemExpired(expiredAt: string | null): boolean {
    if (!expiredAt) return false;
    return new Date(expiredAt) < new Date();
}

export const isExpired = isItemExpired;

export function useItemShort() {
    const deleteItem = (id: number, options?: UseItemShortOptions) => {
        const message = options?.confirmMessage ?? 'Yakin ingin menghapus Short URL item ini?';
        if (confirm(message)) {
            router.delete(itemDestroy(id).url, {
                preserveScroll: true,
                onSuccess: options?.onSuccess,
                onError: options?.onError,
            });
        }
    };

    return {
        deleteItem,
    };
}
