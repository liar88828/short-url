import { CopyButton } from '@/components/copy-button';
import { TerminalIcon } from 'lucide-react';

export interface SandboxCurlPreviewProps {
    curlCommand: string;
    label?: string;
    className?: string;
}

export function SandboxCurlPreview({
    curlCommand,
    label = 'Perintah cURL yang ekuivalen:',
    className = '',
}: SandboxCurlPreviewProps) {
    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <TerminalIcon className="h-3.5 w-3.5 text-primary" />
                    {label}
                </span>
                <CopyButton text={curlCommand} label="Salin cURL" />
            </div>
            <pre className="bg-zinc-950 text-zinc-200 dark:bg-zinc-900 overflow-x-auto rounded-md p-3 font-mono text-xs leading-relaxed border border-zinc-800">
                {curlCommand}
            </pre>
        </div>
    );
}
