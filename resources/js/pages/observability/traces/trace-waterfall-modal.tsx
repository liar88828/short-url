import { useEffect, useState } from 'react';
import { show as showTrace } from '@/actions/App/Http/Controllers/ObservabilityTracesController';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { CopyButton } from '@/components/copy-button';
import { AlertTriangleIcon, ArrowRightIcon, ClockIcon, CpuIcon, DatabaseIcon, FlameIcon, GlobeIcon, LayersIcon, ServerIcon } from 'lucide-react';

export type RequestTraceRow = {
    id: number;
    trace_id: string;
    method: string;
    path: string;
    route_name: string | null;
    service_name: string;
    status_code: number;
    duration_ms: number;
    memory_peak_kb: number;
    sql_count: number;
    sql_duration_ms: number;
    http_client_count: number;
    ip_address: string | null;
    is_error: boolean;
    error_message: string | null;
    started_at: string;
    spans_count?: number;
    user?: {
        id: number;
        name: string;
        email: string;
    } | null;
};

export type TraceSpanItem = {
    id: number;
    span_id: string;
    parent_span_id: string | null;
    component: string;
    operation: string;
    status: string;
    start_offset_ms: number;
    duration_ms: number;
    metadata: Record<string, unknown> | null;
};

type TraceDetailPayload = {
    trace: RequestTraceRow & { spans: TraceSpanItem[] };
    bottleneck: TraceSpanItem | null;
    componentBreakdown: Array<{
        component: string;
        count: number;
        total_ms: number;
    }>;
};

function getComponentColor(component: string, status: string) {
    if (status === 'error') {
        return {
            badge: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
            bar: 'bg-rose-500',
        };
    }

    switch (component) {
        case 'http.server':
            return { badge: 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300', bar: 'bg-slate-500' };
        case 'controller':
            return { badge: 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400', bar: 'bg-blue-500' };
        case 'db.query':
            return {
                badge:
                    status === 'warning' ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                bar: status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500',
            };
        case 'http.client':
            return { badge: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400', bar: 'bg-cyan-500' };
        default:
            return { badge: 'border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400', bar: 'bg-purple-500' };
    }
}

function TraceWaterfallContent({ traceId }: { traceId: number }) {
    const [detail, setDetail] = useState<TraceDetailPayload | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedSpan, setSelectedSpan] = useState<TraceSpanItem | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        fetch(showTrace(traceId).url, {
            signal: controller.signal,
            headers: {
                Accept: 'application/json',
                'X-Observability-Poll': '1',
            },
        })
            .then(async (res) => {
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }

                return (await res.json()) as TraceDetailPayload;
            })
            .then((data) => {
                setDetail(data);
                setSelectedSpan(data.bottleneck ?? data.trace.spans[0] ?? null);
                setLoading(false);
            })
            .catch((err: unknown) => {
                if (err instanceof DOMException && err.name === 'AbortError') {
                    return;
                }

                setError('Gagal memuat detail trace.');
                setLoading(false);
            });

        return () => controller.abort();
    }, [traceId]);

    const trace = detail?.trace;
    const totalMs = Math.max(1, trace?.duration_ms ?? 1);

    return (
        <>
            <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 text-base">
                    <LayersIcon className="h-4 w-4 text-primary" />
                    Distributed Trace Waterfall
                    {trace && (
                        <Badge variant="outline" className="font-mono text-xs">
                            {trace.method} {trace.path}
                        </Badge>
                    )}
                </DialogTitle>
                <DialogDescription>End-to-end execution path across middleware, controller, database queries, and outbound HTTP calls.</DialogDescription>
            </DialogHeader>

            {loading && (
                <div className="space-y-3 py-4">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-56 w-full" />
                </div>
            )}

            {error && <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-400">{error}</div>}

            {!loading && !error && detail && trace && (
                <div className="min-w-0 space-y-4">
                    {/* Trace Overview Bar */}
                    <div className="grid gap-3 rounded-lg border bg-muted/30 p-3.5 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                            <div className="text-[11px] text-muted-foreground">Trace ID</div>
                            <div className="mt-1 flex items-center gap-1.5 font-mono text-xs font-medium">
                                <span className="truncate">{trace.trace_id}</span>
                                <CopyButton text={trace.trace_id} label="Salin" className="h-6 px-1.5 text-[10px]" />
                            </div>
                        </div>
                        <div>
                            <div className="text-[11px] text-muted-foreground">Total Duration & Status</div>
                            <div className="mt-1 flex items-center gap-2">
                                <span className="font-mono text-sm font-bold">{trace.duration_ms} ms</span>
                                <Badge
                                    variant="outline"
                                    className={
                                        trace.is_error
                                            ? 'border-rose-500/30 bg-rose-500/10 font-mono text-xs text-rose-600 dark:text-rose-400'
                                            : 'border-emerald-500/30 bg-emerald-500/10 font-mono text-xs text-emerald-600 dark:text-emerald-400'
                                    }
                                >
                                    HTTP {trace.status_code}
                                </Badge>
                            </div>
                        </div>
                        <div>
                            <div className="text-[11px] text-muted-foreground">Database & Outbound HTTP</div>
                            <div className="mt-1 flex items-center gap-3 font-mono text-xs">
                                <span className="inline-flex items-center gap-1">
                                    <DatabaseIcon className="h-3.5 w-3.5 text-emerald-500" />
                                    {trace.sql_count} SQL ({Math.round(trace.sql_duration_ms * 10) / 10}ms)
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <GlobeIcon className="h-3.5 w-3.5 text-cyan-500" />
                                    {trace.http_client_count} HTTP
                                </span>
                            </div>
                        </div>
                        <div>
                            <div className="text-[11px] text-muted-foreground">Peak Memory & Client</div>
                            <div className="mt-1 flex items-center gap-2 font-mono text-xs">
                                <CpuIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                <span>{Math.round((trace.memory_peak_kb / 1024) * 10) / 10} MB</span>
                                <span className="text-muted-foreground">· {trace.ip_address ?? '-'}</span>
                            </div>
                        </div>
                    </div>

                    {/* Component Path & Bottleneck Callout */}
                    <div className="grid gap-3 lg:grid-cols-2">
                        <div className="rounded-lg border p-3">
                            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                                <ServerIcon className="h-3.5 w-3.5" />
                                Component Interaction Flow
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                                {detail.componentBreakdown.map((item, idx) => {
                                    const color = getComponentColor(item.component, 'ok');

                                    return (
                                        <div key={item.component} className="flex items-center gap-1.5">
                                            <Badge variant="outline" className={`font-mono text-[11px] ${color.badge}`}>
                                                {item.component} ({item.count}x · {item.total_ms}ms)
                                            </Badge>
                                            {idx < detail.componentBreakdown.length - 1 && <ArrowRightIcon className="h-3 w-3 text-muted-foreground" />}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {detail.bottleneck && (
                            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 uppercase dark:text-amber-400">
                                        <FlameIcon className="h-3.5 w-3.5" />
                                        Primary Bottleneck Span
                                    </span>
                                    <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                                        {detail.bottleneck.duration_ms} ms ({Math.min(100, Math.round((detail.bottleneck.duration_ms / totalMs) * 100))}%)
                                    </span>
                                </div>
                                <p className="mt-1 truncate font-mono text-xs text-foreground">{detail.bottleneck.operation}</p>
                            </div>
                        )}
                    </div>

                    {/* Waterfall Timeline */}
                    <div className="overflow-hidden rounded-lg border">
                        <div className="grid grid-cols-12 border-b bg-muted/60 px-3 py-2 font-mono text-[11px] font-semibold text-muted-foreground">
                            <div className="col-span-5">Component & Operation</div>
                            <div className="col-span-5 flex justify-between px-2">
                                <span>0ms</span>
                                <span>{Math.round(totalMs * 0.5)}ms</span>
                                <span>{totalMs}ms</span>
                            </div>
                            <div className="col-span-2 text-right">Duration</div>
                        </div>

                        <div className="max-h-72 divide-y overflow-y-auto">
                            {trace.spans.map((span) => {
                                const leftPct = Math.min(98, Math.max(0, (span.start_offset_ms / totalMs) * 100));
                                const widthPct = Math.min(100 - leftPct, Math.max(1.5, (span.duration_ms / totalMs) * 100));
                                const colors = getComponentColor(span.component, span.status);
                                const isChild = span.parent_span_id !== null;
                                const isSelected = selectedSpan?.id === span.id;
                                const isBottleneck = detail.bottleneck?.id === span.id;

                                return (
                                    <button
                                        key={span.id}
                                        type="button"
                                        onClick={() => setSelectedSpan(span)}
                                        className={`grid w-full grid-cols-12 items-center px-3 py-2 text-left text-xs transition-colors hover:bg-muted/50 ${
                                            isSelected ? 'bg-primary/5 ring-1 ring-primary/30 ring-inset' : ''
                                        }`}
                                    >
                                        <div className={`col-span-5 flex items-center gap-2 pr-2 ${isChild ? 'pl-3' : ''}`}>
                                            <Badge variant="outline" className={`shrink-0 font-mono text-[10px] ${colors.badge}`}>
                                                {span.component}
                                            </Badge>
                                            <span className="truncate font-mono text-[11px] text-foreground">{span.operation}</span>
                                            {isBottleneck && (
                                                <span title="Slowest span bottleneck" className="shrink-0">
                                                    <AlertTriangleIcon className="h-3.5 w-3.5 text-amber-500" />
                                                </span>
                                            )}
                                        </div>

                                        <div className="col-span-5 px-2">
                                            <div className="relative h-4 w-full rounded bg-muted/60">
                                                <div
                                                    className={`absolute top-0.5 bottom-0.5 rounded-sm ${colors.bar}`}
                                                    style={{
                                                        left: `${leftPct}%`,
                                                        width: `${widthPct}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>

                                        <div className="col-span-2 text-right font-mono text-[11px] font-medium tabular-nums">{span.duration_ms} ms</div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Selected Span Details */}
                    {selectedSpan && (
                        <div className="rounded-lg border bg-card p-3.5">
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-muted-foreground uppercase">Span Inspector</span>
                                    <Badge variant="outline" className="font-mono text-[10px]">
                                        {selectedSpan.component}
                                    </Badge>
                                    <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                                        <ClockIcon className="h-3 w-3" />+{selectedSpan.start_offset_ms}ms · {selectedSpan.duration_ms}ms
                                    </span>
                                </div>
                                <CopyButton text={selectedSpan.operation} label="Salin Operation" />
                            </div>
                            <p className="rounded bg-muted/40 p-2 font-mono text-xs break-all text-foreground">{selectedSpan.operation}</p>
                            {selectedSpan.metadata && (
                                <pre className="mt-2 max-h-44 overflow-auto rounded bg-muted/40 p-2 font-mono text-[11px] text-foreground">{JSON.stringify(selectedSpan.metadata, null, 2)}</pre>
                            )}
                        </div>
                    )}
                </div>
            )}
        </>
    );
}

type Props = {
    traceId: number | null;
    onClose: () => void;
};

export function TraceWaterfallModal({ traceId, onClose }: Props) {
    return (
        <Dialog open={traceId !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[92vh] w-[96vw] max-w-[96vw] overflow-y-auto sm:max-w-[96vw]">
                {traceId !== null && <TraceWaterfallContent key={traceId} traceId={traceId} />}
            </DialogContent>
        </Dialog>
    );
}
