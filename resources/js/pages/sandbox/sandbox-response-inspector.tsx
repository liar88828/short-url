import { Link } from '@inertiajs/react';
import { logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { EvaBadge } from '@/components/evangelion/badge';
import { EvaButton } from '@/components/evangelion/button';
import { CopyButton } from '@/components/copy-button';
import { CodeIcon, ClockIcon, CheckCircle2Icon, HistoryIcon, SparklesIcon, PlayIcon } from 'lucide-react';
import { useSandboxStore } from '@/stores/use-sandbox-store';

export type ResponseState = {
    status: number;
    statusText: string;
    timeMs: number;
    headers: Record<string, string>;
    body: string;
    isJson: boolean;
} | null;

export interface SandboxResponseInspectorProps {
    onOpenGenerateSchema: () => void;
}

export function getStatusColor(status: number): string {
    if (status >= 200 && status < 300) return 'bg-emerald-600 text-white';

    if (status >= 400 && status < 500) return 'bg-amber-600 text-white';

    if (status >= 500) return 'bg-rose-600 text-white';

    return 'bg-zinc-600 text-white';
}

export function SandboxResponseInspector({ onOpenGenerateSchema }: SandboxResponseInspectorProps) {
    const { response, savedSchemaInfo, getSelectedItem } = useSandboxStore();
    const selectedItem = getSelectedItem();

    return (
        <div className="flex min-h-[380px] flex-col rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <CodeIcon className="h-4 w-4 text-primary" />
                    Hasil Response
                </h3>

                {response && (
                    <div className="flex flex-wrap items-center gap-2">
                        <EvaBadge
                            variant={response.status >= 500 ? 'emergency' : response.status >= 400 ? 'default' : response.status >= 200 && response.status < 300 ? 'mint' : 'monolith'}
                            className="text-xs"
                        >
                            {response.status} {response.statusText}
                        </EvaBadge>
                        <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
                            <ClockIcon className="h-3 w-3" />
                            {response.timeMs} ms
                        </span>
                        {response.headers['x-gateway-cache'] && (
                            <EvaBadge variant={response.headers['x-gateway-cache'] === 'HIT' ? 'mint' : 'default'} className="font-mono text-[10px]">
                                Cache: {response.headers['x-gateway-cache']}
                            </EvaBadge>
                        )}
                        {savedSchemaInfo && (
                            <EvaBadge variant="mint" className="flex items-center gap-1 text-[11px]">
                                <CheckCircle2Icon className="h-3 w-3" />
                                Schema Tersimpan di DB
                            </EvaBadge>
                        )}
                        {selectedItem && (
                            <EvaButton variant="monolith" size="sm" className="h-6 px-2 text-[11px]" asChild>
                                <Link href={itemLogs(selectedItem.id).url}>
                                    <HistoryIcon className="mr-1 h-3 w-3 text-primary" />
                                    Lihat di Log
                                </Link>
                            </EvaButton>
                        )}
                    </div>
                )}
            </div>

            {response ? (
                <div className="flex flex-1 flex-col gap-3 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs text-muted-foreground">{response.isJson ? 'application/json' : 'text/plain'}</span>
                        <div className="flex items-center gap-2">
                            <EvaButton type="button" variant="primary" size="sm" onClick={onOpenGenerateSchema} className="h-7 text-xs">
                                <SparklesIcon className="mr-1.5 h-3.5 w-3.5" />
                                Generate Schema &amp; Mock
                            </EvaButton>
                            <CopyButton text={response.body} label="Salin Body" variant="ghost" />
                        </div>
                    </div>

                    {/* Body display */}
                    <pre className="max-h-[420px] flex-1 overflow-auto rounded-md bg-zinc-950 p-3 font-mono text-xs leading-relaxed text-zinc-200 dark:bg-zinc-900">
                        {response.body || '<Response body kosong>'}
                    </pre>

                    {selectedItem && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs text-muted-foreground">
                            <span>Tercatat otomatis di log gateway</span>
                            <EvaButton variant="monolith" size="sm" className="h-6 px-2 text-xs" asChild>
                                <Link href={itemLogs(selectedItem.id).url}>
                                    <HistoryIcon className="mr-1 h-3.5 w-3.5" />
                                    Buka Log /{selectedItem.short_url} &rarr;
                                </Link>
                            </EvaButton>
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-muted-foreground">
                    <PlayIcon className="mb-3 h-10 w-10 text-primary opacity-30" />
                    <p className="text-sm font-medium text-foreground">Belum ada request dikirim</p>
                    <p className="mt-1 max-w-xs text-xs">
                        Klik tombol <strong>Kirim</strong> di sebelah kiri untuk menguji gateway secara live.
                    </p>
                </div>
            )}
        </div>
    );
}
