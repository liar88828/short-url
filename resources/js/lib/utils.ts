import type { InertiaLinkProps } from '@inertiajs/react';
import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}

export function readXsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

export function resolveOriginFromUrl(rawUrl: string): string {
    const trimmed = rawUrl.trim().replace(/\/+$/, '');

    try {
        return new URL(trimmed).origin;
    } catch {
        return trimmed;
    }
}

export function nowMs(): number {
    return performance.now();
}

export function readStoredCooldownSeconds(storageKey: string): number {
    try {
        const raw = window.localStorage.getItem(storageKey);

        if (!raw) {
            return 0;
        }

        const untilMs = Number.parseInt(raw, 10);

        if (!Number.isFinite(untilMs)) {
            return 0;
        }

        const diff = Math.ceil((untilMs - Date.now()) / 1000);

        if (diff <= 0) {
            window.localStorage.removeItem(storageKey);

            return 0;
        }

        return diff;
    } catch {
        return 0;
    }
}

export function writeStoredCooldownSeconds(storageKey: string, seconds: number): void {
    try {
        if (seconds <= 0) {
            window.localStorage.removeItem(storageKey);

            return;
        }

        window.localStorage.setItem(storageKey, String(Date.now() + seconds * 1000));
    } catch {
        // Ignore storage errors
    }
}

export function toggleId(list: number[], id: number): number[] {
    return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function createObjectUrlSafe(file: File | null): string | null {
    if (!file) {
        return null;
    }

    return URL.createObjectURL(file);
}

export function normalizeSecondaryUrls(items: Array<{ url: string; active: boolean }>): Array<{ url: string; redirect_url: string; active: boolean }> {
    return items
        .map((item) => {
            const origin = resolveOriginFromUrl(item.url);

            return {
                url: origin,
                redirect_url: origin ? `${origin}/auth/callback` : '',
                active: Boolean(item.active),
            };
        })
        .filter((item) => item.url !== '');
}
