import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { playSfx, setSfxEnabled } from '@/components/evangelion/sfx';

const STORAGE_KEY = 'eva-sfx';
const CHANGE_EVENT = 'eva-sfx-change';

function getSnapshot(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }

    return window.localStorage.getItem(STORAGE_KEY) === 'on';
}

function getServerSnapshot(): boolean {
    return false;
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

export function useEvaSfx(): [boolean, (enabled: boolean) => void] {
    const enabled = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    useEffect(() => {
        setSfxEnabled(enabled);
    }, [enabled]);

    const setEnabled = useCallback((next: boolean) => {
        if (typeof window === 'undefined') {
            return;
        }

        setSfxEnabled(next);
        window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
        window.dispatchEvent(new Event(CHANGE_EVENT));

        if (next) {
            playSfx('confirm');
        }
    }, []);

    return [enabled, setEnabled];
}
