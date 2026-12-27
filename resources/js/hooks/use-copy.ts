import { useState, useCallback } from 'react';
import { toast } from 'sonner';

export interface UseCopyOptions {
    /** Custom title / message for success toast. Defaults to 'Berhasil disalin!' */
    successMessage?: string;
    /** Custom description for toast. Pass string for custom text, false to disable description */
    description?: string | boolean;
    /** Optional key identifier to track which specific item was copied */
    key?: string;
    /** Timeout in milliseconds before `copied` boolean resets to false. Defaults to 2000 */
    timeout?: number;
    /** If true, skips showing toast notification */
    silent?: boolean;
}

/**
 * Fallback mechanism for copying text when navigator.clipboard is unavailable
 * (e.g. non-HTTPS environments like http://*.test or restricted iframe contexts).
 */
function fallbackCopyTextToClipboard(text: string): boolean {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    textArea.style.opacity = '0';
    textArea.setAttribute('readonly', '');

    const container = (document.activeElement?.closest('[role="dialog"]') as HTMLElement | null) ?? document.body;
    container.appendChild(textArea);
    textArea.focus({ preventScroll: true });
    textArea.select();
    textArea.setSelectionRange(0, text.length);

    try {
        const successful = document.execCommand('copy');
        container.removeChild(textArea);

        return successful;
    } catch (err) {
        console.warn('Fallback copy failed', err);
        container.removeChild(textArea);

        return false;
    }
}

/**
 * Robust copy helper that handles modern navigator.clipboard and fallback.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
    if (!text && text !== '') return false;

    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
            await navigator.clipboard.writeText(text);

            return true;
        } catch {
            // Fallback to execCommand if permission denied or non-secure context
            return fallbackCopyTextToClipboard(text);
        }
    }

    return fallbackCopyTextToClipboard(text);
}

/**
 * React hook for copying text to clipboard with Sonner toast feedback and state tracking.
 */
export function useCopy(defaultOptions?: UseCopyOptions) {
    const [copied, setCopied] = useState(false);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const copy = useCallback(
        async (text: string, options?: UseCopyOptions): Promise<boolean> => {
            if (!text && text !== '') return false;

            const opts = { ...defaultOptions, ...options };
            const success = await copyToClipboard(text);
            const timeoutMs = opts.timeout ?? 2000;

            if (success) {
                setCopied(true);
                window.setTimeout(() => setCopied(false), timeoutMs);

                if (opts.key) {
                    const activeKey = opts.key;
                    setCopiedKey(activeKey);
                    window.setTimeout(() => setCopiedKey((current) => (current === activeKey ? null : current)), timeoutMs);
                }

                if (!opts.silent) {
                    let desc: string | undefined;

                    if (typeof opts.description === 'string') {
                        desc = opts.description;
                    } else if (opts.description !== false) {
                        desc = text.length > 60 ? `${text.slice(0, 60)}...` : text;
                    }

                    toast.success(opts.successMessage ?? 'Tersalin ke clipboard!', {
                        description: desc,
                    });
                }

                return true;
            } else {
                toast.error('Gagal menyalin ke clipboard', {
                    description: 'Silakan pilih dan salin teks secara manual.',
                });

                return false;
            }
        },
        [defaultOptions],
    );

    return { copy, copied, copiedKey };
}

export default useCopy;
