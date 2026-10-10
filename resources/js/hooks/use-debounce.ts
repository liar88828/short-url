import { useEffect, useState } from 'react';

/**
 * Custom hook to debounce a fast-changing value.
 *
 * @param value The value to debounce.
 * @param delay Milliseconds delay before updating the debounced value. Defaults to 400ms.
 */
export function useDebounce<T>(value: T, delay: number = 400): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(timer);
        };
    }, [value, delay]);

    return debouncedValue;
}
