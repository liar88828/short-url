import { CopyButton } from '@/components/copy-button';
import { TerminalIcon } from 'lucide-react';

export interface SandboxCurlPreviewProps {
    curlCommand: string;
    label?: string;
    className?: string;
}

export function SandboxCurlPreview({ curlCommand, label = 'Perintah cURL yang ekuivalen:', className = '' }: SandboxCurlPreviewProps) {
    const singleLineCurl = curlCommand
        .replace(/\\\r?\n\s*/g, ' ')
        .replace(/\r?\n\s*/g, ' ')
        .trim();

    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <TerminalIcon className="h-3.5 w-3.5 shrink-0 text-primary" />
                    {label}
                </span>
                <CopyButton text={singleLineCurl} label="Salin cURL" />
            </div>
            <pre className="rounded-md border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap text-zinc-200 dark:bg-zinc-900">{singleLineCurl}</pre>
        </div>
    );
}
