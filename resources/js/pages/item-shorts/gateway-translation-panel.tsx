import type { ReactNode } from 'react';
import { EvaBadge } from '@/components/evangelion/badge';
import { CopyButton } from '@/components/copy-button';
import { KeyIcon, TerminalIcon } from 'lucide-react';

export interface GatewayTranslationPanelProps {
    icon: ReactNode;
    title: string;
    titleClassName: string;
    badgeLabel: string;
    badgeClassName: string;
    urlLabel: string;
    copyUrl?: string | null;
    urlContent: ReactNode;
    tokenLabel: string;
    tokenIconClassName?: string;
    token?: string | null;
    tokenFallback?: string;
    curlLabel: string;
    curlIconClassName?: string;
    curlCommand: string;
}

export function GatewayTranslationPanel({
    icon,
    title,
    titleClassName,
    badgeLabel,
    badgeClassName,
    urlLabel,
    copyUrl,
    urlContent,
    tokenLabel,
    tokenIconClassName = 'text-amber-500',
    token,
    tokenFallback = 'Tidak tersedia',
    curlLabel,
    curlIconClassName = 'text-blue-500',
    curlCommand,
}: GatewayTranslationPanelProps) {
    return (
        <div className="flex min-w-0 flex-col gap-3 rounded-lg border bg-muted/30 p-3.5">
            <div className="flex items-center justify-between">
                <span className={`flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase ${titleClassName}`}>
                    {icon}
                    {title}
                </span>
                <EvaBadge variant="monolith" className={`text-[10px] ${badgeClassName}`}>
                    {badgeLabel}
                </EvaBadge>
            </div>

            {/* Destination / Calling URL */}
            <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{urlLabel}</span>
                    {copyUrl && <CopyButton text={copyUrl} label="Salin URL" />}
                </div>
                <div className="rounded-md border bg-background px-3 py-2 font-mono text-xs break-all text-foreground">{urlContent}</div>
            </div>

            {/* Bearer Token */}
            <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                        <KeyIcon className={`h-3 w-3 ${tokenIconClassName}`} />
                        {tokenLabel}
                    </span>
                    {token && <CopyButton text={token} label="Salin Token" />}
                </div>
                <div className="rounded-md border bg-background px-3 py-2 font-mono text-xs break-all text-foreground">
                    {token ?? <span className="text-muted-foreground italic">{tokenFallback}</span>}
                </div>
            </div>

            {/* cURL Sample */}
            <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                        <TerminalIcon className={`h-3 w-3 ${curlIconClassName}`} />
                        {curlLabel}
                    </span>
                    <CopyButton text={curlCommand} label="Salin cURL" />
                </div>
                <pre className="max-w-full overflow-x-auto rounded-md border border-zinc-800 bg-zinc-950 p-2.5 font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap text-zinc-200 dark:bg-zinc-900">
                    {curlCommand}
                </pre>
            </div>
        </div>
    );
}
