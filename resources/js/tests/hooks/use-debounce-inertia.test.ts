import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDebounceInertia } from '@/hooks/use-debounce-inertia';
import { router } from '@inertiajs/react';

vi.mock('@inertiajs/react', () => ({
    router: {
        get: vi.fn(),
    },
}));

describe('useDebounceInertia', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('does not trigger router.get on initial render', () => {
        renderHook(() =>
            useDebounceInertia({
                url: '/test-url',
                params: { search: '', category: '' },
            })
        );

        expect(router.get).not.toHaveBeenCalled();
    });

    it('debounces calls when debounced params change', () => {
        const { rerender } = renderHook(
            ({ search }) =>
                useDebounceInertia({
                    url: '/test-url',
                    params: { search },
                    delay: 400,
                }),
            { initialProps: { search: '' } }
        );

        // Update prop
        rerender({ search: 'query' });
        expect(router.get).not.toHaveBeenCalled();

        // Advance before delay
        act(() => {
            vi.advanceTimersByTime(200);
        });
        expect(router.get).not.toHaveBeenCalled();

        // Advance to complete delay
        act(() => {
            vi.advanceTimersByTime(250);
        });
        expect(router.get).toHaveBeenCalledTimes(1);
        expect(router.get).toHaveBeenCalledWith(
            '/test-url',
            { search: 'query' },
            { preserveState: true, replace: true }
        );
    });

    it('immediately calls router.get when an immediate key changes', () => {
        const { rerender } = renderHook(
            ({ method, search }) =>
                useDebounceInertia({
                    url: '/test-url',
                    params: { search, method },
                    delay: 400,
                    immediateKeys: ['method'],
                }),
            { initialProps: { method: 'GET', search: '' } }
        );

        rerender({ method: 'POST', search: '' });

        expect(router.get).toHaveBeenCalledTimes(1);
        expect(router.get).toHaveBeenCalledWith(
            '/test-url',
            { search: undefined, method: 'POST' },
            { preserveState: true, replace: true }
        );
    });

    it('fires immediately when trigger() is called', () => {
        const { result, rerender } = renderHook(
            ({ search }) =>
                useDebounceInertia({
                    url: '/test-url',
                    params: { search },
                    delay: 400,
                }),
            { initialProps: { search: 'initial' } }
        );

        rerender({ search: 'instant' });
        expect(router.get).not.toHaveBeenCalled();

        act(() => {
            result.current.trigger();
        });

        expect(router.get).toHaveBeenCalledWith(
            '/test-url',
            { search: 'instant' },
            { preserveState: true, replace: true }
        );
    });

    it('resets and sends custom or empty params on reset()', () => {
        const { result } = renderHook(() =>
            useDebounceInertia({
                url: '/test-url',
                params: { search: 'active' },
            })
        );

        act(() => {
            result.current.reset();
        });

        expect(router.get).toHaveBeenCalledWith(
            '/test-url',
            {},
            { preserveState: true, replace: true }
        );
    });
});
