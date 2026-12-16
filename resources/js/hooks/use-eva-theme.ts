import { useCallback, useSyncExternalStore } from 'react';
import type { EvaTheme } from '@/components/evangelion/theme';

const STORAGE_KEY = 'eva-theme';
const CHANGE_EVENT = 'eva-theme-change';
const VALID_THEMES: readonly EvaTheme[] = ['original', 'modern', 'mono'];

function getSnapshot(): EvaTheme {
    if (typeof window === 'undefined') {
        return 'original';
    }

    const stored = window.localStorage.getItem(STORAGE_KEY) as EvaTheme | null;

    return stored && VALID_THEMES.includes(stored) ? stored : 'original';
}

function getServerSnapshot(): EvaTheme {
    return 'original';
}

function subscribe(callback: () => void): () => void {
    if (typeof window === 'undefined') {
        return () => {};
    }

    const handler = () => callback();
    window.addEventListener('storage', handler);
    window.addEventListener(CHANGE_EVENT, handler);

    return () => {
        window.removeEventListener('storage', handler);
        window.removeEventListener(CHANGE_EVENT, handler);
    };
}

export function useEvaTheme(): [EvaTheme, (theme: EvaTheme) => void] {
    const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    const setTheme = useCallback((nextTheme: EvaTheme) => {
        if (typeof window === 'undefined') {
            return;
        }

        window.localStorage.setItem(STORAGE_KEY, nextTheme);
        window.dispatchEvent(new Event(CHANGE_EVENT));
    }, []);

    return [theme, setTheme];
}
