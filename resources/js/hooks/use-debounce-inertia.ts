import { useEffect, useRef, useCallback } from 'react';
import { router } from '@inertiajs/react';

export interface UseDebounceInertiaOptions<T extends Record<string, unknown> = Record<string, unknown>> {
    url: string;
    params: T;
    delay?: number;
    immediateKeys?: string[];
    preserveState?: boolean;
    replace?: boolean;
    cleanEmpty?: boolean;
}

/**
 * Custom hook to debounce and synchronize Inertia router filter queries.
 *
 * Automatically triggers `router.get` with debounced text fields and
 * immediate select dropdown updates, and provides `trigger` and `reset` helpers.
 */
export function useDebounceInertia<T extends Record<string, unknown> = Record<string, unknown>>({
    url,
    params,
    delay = 400,
    immediateKeys = [],
    preserveState = true,
    replace = true,
    cleanEmpty = true,
}: UseDebounceInertiaOptions<T>) {
    const isFirstRender = useRef(true);
    const isResetting = useRef(false);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastSentParamsRef = useRef<string>('');

    const sanitize = useCallback(
        (data: Record<string, unknown>) => {
            const result: Record<string, unknown> = {};

            for (const [k, v] of Object.entries(data)) {
                if (cleanEmpty && (v === '' || v === null)) {
                    result[k] = undefined;
                } else {
                    result[k] = v;
                }
            }

            return result;
        },
        [cleanEmpty],
    );

    const executeGet = useCallback(
        (customParams?: Record<string, unknown>) => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
            }

            const dataToSend = sanitize(customParams ?? params);
            lastSentParamsRef.current = JSON.stringify(dataToSend);
            router.get(url, dataToSend as Parameters<typeof router.get>[1], { preserveState, replace });
        },
        [url, params, sanitize, preserveState, replace],
    );

    const prevParamsRef = useRef<Record<string, unknown>>(params);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            lastSentParamsRef.current = JSON.stringify(sanitize(params));
            prevParamsRef.current = params;

            return;
        }

        if (isResetting.current) {
            isResetting.current = false;
            prevParamsRef.current = params;

            return;
        }

        const prev = prevParamsRef.current;
        prevParamsRef.current = params;

        // Check if anything actually changed
        let hasChanges = false;
        let onlyImmediateChanged = true;

        const allKeys = new Set([...Object.keys(prev), ...Object.keys(params)]);

        for (const key of allKeys) {
            if (prev[key] !== params[key]) {
                hasChanges = true;

                if (!immediateKeys.includes(key)) {
                    onlyImmediateChanged = false;
                }
            }
        }

        if (!hasChanges) {
            return;
        }

        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }

        if (onlyImmediateChanged) {
            executeGet();
        } else {
            timerRef.current = setTimeout(() => {
                executeGet();
            }, delay);
        }

        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
            }
        };
    }, [params, delay, immediateKeys, executeGet, sanitize]);

    const reset = useCallback(
        (emptyParams: Record<string, unknown> = {}) => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
            }

            isResetting.current = true;
            router.get(url, emptyParams as Parameters<typeof router.get>[1], { preserveState, replace });
        },
        [url, preserveState, replace],
    );

    const trigger = useCallback(() => {
        executeGet();
    }, [executeGet]);

    return {
        trigger,
        reset,
    };
}
