import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import { AlertCircleIcon, AlertTriangleIcon, BugIcon, ClockIcon, FileTextIcon, InfoIcon } from 'lucide-react';

export type SystemLogEntry = {
    id: string;
    timestamp: string;
    environment: string;
    level: string;
    message: string;
    context: Record<string, unknown> | null;
    context_raw: string | null;
    stack_trace: string | null;
    has_stack_trace: boolean;
};

export function LogLevelBadge({ level }: { level: string }) {
    const normalized = level.toLowerCase();

    if (['emergency', 'alert', 'critical', 'error'].includes(normalized)) {
        return (
            <Badge variant="outline" className="gap-1 border-rose-500/30 bg-rose-500/10 font-mono text-[10px] font-semibold text-rose-600 uppercase dark:text-rose-400">
                <AlertCircleIcon className="h-3 w-3" />
                {normalized}
            </Badge>
        );
    }

    if (normalized === 'warning') {
        return (
            <Badge variant="outline" className="gap-1 border-amber-500/30 bg-amber-500/10 font-mono text-[10px] font-semibold text-amber-600 uppercase dark:text-amber-400">
                <AlertTriangleIcon className="h-3 w-3" />
                {normalized}
            </Badge>
        );
    }

    if (normalized === 'debug') {
        return (
            <Badge variant="outline" className="gap-1 border-purple-500/30 bg-purple-500/10 font-mono text-[10px] font-semibold text-purple-600 uppercase dark:text-purple-400">
                <BugIcon className="h-3 w-3" />
                {normalized}
            </Badge>
        );
    }

    return (
        <Badge variant="outline" className="gap-1 border-sky-500/30 bg-sky-500/10 font-mono text-[10px] font-semibold text-sky-600 uppercase dark:text-sky-400">
            <InfoIcon className="h-3 w-3" />
            {normalized}
        </Badge>
    );
}

type Props = {
    entry: SystemLogEntry | null;
    onClose: () => void;
};

export function LogEntryModal({ entry, onClose }: Props) {
    return (
        <Dialog open={entry !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[92vh] w-[96vw] max-w-[96vw] overflow-y-auto sm:max-w-[96vw]">
                {entry && (
                    <>
                        <DialogHeader className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <LogLevelBadge level={entry.level} />
                                <Badge variant="secondary" className="font-mono text-[10px]">
                                    {entry.environment}
                                </Badge>
                                <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                                    <ClockIcon className="h-3.5 w-3.5" />
                                    {entry.timestamp}
                                </span>
                            </div>
                            <DialogTitle className="mt-1 text-base leading-snug font-semibold break-words">Log Event Detail</DialogTitle>
                            <DialogDescription className="sr-only">Detailed message, context, and stack trace for system log entry</DialogDescription>
                        </DialogHeader>

                        <div className="mt-2 min-w-0 space-y-4">
                            {/* Message */}
                            <div className="rounded-lg border bg-muted/30 p-3.5">
                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Message</span>
                                    <CopyButton text={entry.message} label="Salin Message" />
                                </div>
                                <p className="font-mono text-xs break-all whitespace-pre-wrap text-foreground">{entry.message}</p>
                            </div>

                            {/* Structured Context JSON */}
                            {entry.context_raw && (
                                <div className="rounded-lg border bg-card p-3.5">
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Structured Context</span>
                                        <CopyButton text={entry.context_raw} label="Salin JSON" />
                                    </div>
                                    <pre className="max-h-60 overflow-auto rounded-md bg-muted/50 p-3 font-mono text-xs text-foreground">{entry.context_raw}</pre>
                                </div>
                            )}

                            {/* Stack Trace */}
                            {entry.stack_trace ? (
                                <div className="rounded-lg border border-rose-500/20 bg-rose-950/5 p-3.5 dark:bg-rose-950/20">
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-rose-600 uppercase dark:text-rose-400">
                                            <FileTextIcon className="h-3.5 w-3.5" />
                                            Stack Trace
                                        </span>
                                        <CopyButton text={entry.stack_trace} label="Salin Stack Trace" />
                                    </div>
                                    <pre className="max-h-80 overflow-auto rounded-md bg-background/90 p-3 font-mono text-[11px] leading-relaxed whitespace-pre text-foreground">
                                        {entry.stack_trace}
                                    </pre>
                                </div>
                            ) : (
                                <div className="rounded-lg border border-dashed p-3 text-center text-xs text-muted-foreground">Tidak ada stack trace pada log entry ini.</div>
                            )}
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
