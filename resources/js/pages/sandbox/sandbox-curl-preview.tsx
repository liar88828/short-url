import { CopyButton } from '@/components/copy-button';
import { TerminalIcon } from 'lucide-react';

export interface SandboxCurlPreviewProps {
    curlCommand: string;
    label?: string;
    className?: string;
}

export function SandboxCurlPreview({ curlCommand, label = 'Perintah cURL yang ekuivalen:', className = '' }: SandboxCurlPreviewProps) {
    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <TerminalIcon className="h-3.5 w-3.5 text-primary" />
                    {label}
                </span>
                <CopyButton text={curlCommand} label="Salin cURL" />
            </div>
            <pre className="overflow-x-auto rounded-md border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs leading-relaxed text-zinc-200 dark:bg-zinc-900">{curlCommand}</pre>
        </div>
    );
}
