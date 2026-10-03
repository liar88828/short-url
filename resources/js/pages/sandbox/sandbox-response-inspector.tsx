import { Link } from '@inertiajs/react';
import { logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import {
    CodeIcon,
    ClockIcon,
    CheckCircle2Icon,
    HistoryIcon,
    SparklesIcon,
    PlayIcon,
} from 'lucide-react';
import type { ItemShort } from '@/types';

export type ResponseState = {
    status: number;
    statusText: string;
    timeMs: number;
    headers: Record<string, string>;
    body: string;
    isJson: boolean;
} | null;

export interface SandboxResponseInspectorProps {
    response: ResponseState;
    savedSchemaInfo: { savedAt: Date } | null;
    selectedItem?: ItemShort;
    onOpenGenerateSchema: () => void;
}

export function getStatusColor(status: number): string {
    if (status >= 200 && status < 300) return 'bg-emerald-600 text-white';
    if (status >= 400 && status < 500) return 'bg-amber-600 text-white';
    if (status >= 500) return 'bg-rose-600 text-white';
    return 'bg-zinc-600 text-white';
}

export function SandboxResponseInspector({
    response,
    savedSchemaInfo,
    selectedItem,
    onOpenGenerateSchema,
}: SandboxResponseInspectorProps) {
    return (
        <div className="rounded-xl border bg-card p-5 shadow-sm min-h-[380px] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3 flex-wrap gap-2">
                <h3 className="font-semibold text-sm flex items-center gap-2">
                    <CodeIcon className="h-4 w-4 text-primary" />
                    Hasil Response
                </h3>

                {response && (
                    <div className="flex items-center gap-2 flex-wrap">
                        <Badge className={`text-xs ${getStatusColor(response.status)}`}>
                            {response.status} {response.statusText}
                        </Badge>
                        <span className="text-muted-foreground flex items-center gap-1 text-xs font-mono">
                            <ClockIcon className="h-3 w-3" />
                            {response.timeMs} ms
                        </span>
                        {savedSchemaInfo && (
                            <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[11px] flex items-center gap-1">
                                <CheckCircle2Icon className="h-3 w-3" />
                                Schema Tersimpan di DB
                            </Badge>
                        )}
                        {selectedItem && (
                            <Button variant="outline" size="sm" className="h-6 text-[11px] px-2" asChild>
                                <Link href={itemLogs(selectedItem.id).url}>
                                    <HistoryIcon className="mr-1 h-3 w-3 text-primary" />
                                    Lihat di Log
                                </Link>
                            </Button>
                        )}
                    </div>
                )}
            </div>

            {response ? (
                <div className="flex-1 flex flex-col gap-3 pt-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-xs text-muted-foreground font-mono">
                            {response.isJson ? 'application/json' : 'text/plain'}
                        </span>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                onClick={onOpenGenerateSchema}
                                className="h-7 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-xs"
                            >
                                <SparklesIcon className="mr-1.5 h-3.5 w-3.5" />
                                Generate Schema &amp; Mock
                            </Button>
                            <CopyButton text={response.body} label="Salin Body" variant="ghost" />
                        </div>
                    </div>

                    {/* Body display */}
                    <pre className="flex-1 max-h-[420px] overflow-auto bg-zinc-950 text-zinc-200 dark:bg-zinc-900 rounded-md p-3 font-mono text-xs leading-relaxed">
                        {response.body || '<Response body kosong>'}
                    </pre>

                    {selectedItem && (
                        <div className="pt-2 border-t flex items-center justify-between text-xs text-muted-foreground flex-wrap gap-2">
                            <span>Tercatat otomatis di log gateway</span>
                            <Button variant="link" size="sm" className="h-auto p-0 text-xs font-semibold text-primary" asChild>
                                <Link href={itemLogs(selectedItem.id).url}>
                                    <HistoryIcon className="mr-1 h-3.5 w-3.5" />
                                    Buka Log /{selectedItem.short_url} &rarr;
                                </Link>
                            </Button>
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-muted-foreground">
                    <PlayIcon className="h-10 w-10 mb-3 opacity-30 text-primary" />
                    <p className="font-medium text-sm text-foreground">Belum ada request dikirim</p>
                    <p className="text-xs mt-1 max-w-xs">
                        Klik tombol <strong>Kirim</strong> di sebelah kiri untuk menguji gateway secara live.
                    </p>
                </div>
            )}
        </div>
    );
}
