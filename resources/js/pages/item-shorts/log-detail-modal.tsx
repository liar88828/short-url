import { Link } from '@inertiajs/react';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import { schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GatewayTranslationPanel } from './gateway-translation-panel';
import { ArrowRightLeftIcon, CheckCircle2Icon, ClockIcon, GlobeIcon, HistoryIcon, LayersIcon, RefreshCwIcon, ServerIcon, ShieldAlertIcon, SparklesIcon, XCircleIcon } from 'lucide-react';
import type { ItemShort, UrlAccessLog } from '@/types';

export interface SchemaPayload {
    id: number;
    sub_path: string;
    label: string;
    http_method: string;
}

export function MethodBadge({ method }: { method: string }) {
    const m = method.toUpperCase();
    const colors: Record<string, string> = {
        GET: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
        POST: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
        PUT: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
        PATCH: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
        DELETE: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    };

    return <span className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${colors[m] ?? 'border-border bg-muted text-muted-foreground'}`}>{m}</span>;
}

export function StatusBadge({ status, failureReason }: { status: number | null; failureReason: string | null }) {
    if (!status && failureReason) {
        return (
            <span className="inline-flex items-center gap-1 rounded border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">
                <XCircleIcon className="h-3 w-3" />
                Auth Failed
            </span>
        );
    }

    if (!status) {
        return (
            <span className="inline-flex items-center gap-1 rounded border border-zinc-500/20 bg-zinc-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                No Status
            </span>
        );
    }

    if (status >= 200 && status < 300) {
        return (
            <span className="inline-flex items-center gap-1 rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2Icon className="h-3 w-3" />
                {status} OK
            </span>
        );
    }

    if (status >= 300 && status < 400) {
        return (
            <span className="inline-flex items-center gap-1 rounded border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                {status} Redirect
            </span>
        );
    }

    if (status >= 400 && status < 500) {
        return (
            <span className="inline-flex items-center gap-1 rounded border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
                <ShieldAlertIcon className="h-3 w-3" />
                {status} Error
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 rounded border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">
            <XCircleIcon className="h-3 w-3" />
            {status} Server Error
        </span>
    );
}

export function FormattedJsonView({ raw }: { raw: string | null }) {
    if (!raw) {
        return <span className="text-xs text-muted-foreground italic">Tidak ada payload respons (empty response body).</span>;
    }

    let formatted: string | null = null;

    try {
        const parsed = JSON.parse(raw);
        formatted = JSON.stringify(parsed, null, 2);
    } catch {
        formatted = null;
    }

    if (formatted !== null) {
        return (
            <div className="relative min-w-0">
                <div className="absolute top-2 right-2 z-10">
                    <CopyButton text={formatted} label="Salin JSON" />
                </div>
                <pre className="max-h-[380px] max-w-full overflow-x-auto rounded-lg bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200 dark:bg-zinc-900">{formatted}</pre>
            </div>
        );
    }

    return (
        <div className="relative min-w-0">
            <div className="absolute top-2 right-2 z-10">
                <CopyButton text={raw} label="Salin Teks" />
            </div>
            <pre className="max-h-[380px] max-w-full overflow-x-auto rounded-lg bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200 dark:bg-zinc-900">{raw}</pre>
        </div>
    );
}

export interface LogDetailModalProps {
    log: UrlAccessLog | null;
    itemShort: ItemShort;
    onClose: () => void;
    onOpenGenerateSchemaModal?: (log: UrlAccessLog) => void;
}

export function LogDetailModal({ log: initialLog, itemShort, onClose, onOpenGenerateSchemaModal }: LogDetailModalProps) {
    const shouldFetch = Boolean(initialLog?.id && itemShort?.id);
    const { data, isValidating } = useSWR<{ log: UrlAccessLog }>(shouldFetch ? `/item-shorts/${itemShort.id}/logs/${initialLog?.id}` : null, fetcher, {
        fallbackData: initialLog ? { log: initialLog } : undefined,
        revalidateOnFocus: false,
    });

    const log = data?.log ?? initialLog;

    return (
        <Dialog open={log !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] w-full max-w-[calc(100vw-2rem)] overflow-x-hidden overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        <HistoryIcon className="h-5 w-5 text-primary" />
                        <DialogTitle className="flex items-center gap-2 text-lg">
                            Detail Log Request #{log?.id}
                            {isValidating && <RefreshCwIcon className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                        </DialogTitle>
                    </div>
                    <DialogDescription>Dicatat pada {log?.accessed_at ? new Date(log.accessed_at).toLocaleString('id-ID') : '-'}</DialogDescription>
                </DialogHeader>

                {log && (
                    <div className="flex min-w-0 flex-col gap-5 pt-2">
                        {/* Status & Method row */}
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 p-3">
                            <div className="flex items-center gap-2">
                                <MethodBadge method={log.http_method} />
                                <StatusBadge status={log.response_status} failureReason={log.failure_reason} />
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1 font-mono">
                                    <ClockIcon className="h-3.5 w-3.5" />
                                    {log.duration_ms !== null ? `${log.duration_ms} ms` : '-'}
                                </span>
                                <span>•</span>
                                <span className="font-mono">{log.ip_address ?? 'IP unknown'}</span>
                            </div>
                        </div>

                        {/* Failure Reason Alert */}
                        {log.failure_reason && (
                            <div className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                                <ShieldAlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                                <div>
                                    <div className="text-xs font-semibold tracking-wider uppercase">Alasan Penolakan / Kegagalan</div>
                                    <div className="mt-0.5 text-sm">{log.failure_reason}</div>
                                </div>
                            </div>
                        )}

                        {/* Gateway Translation View (Short URL & Token -> Target Original URL & Token) */}
                        <div className="flex min-w-0 flex-col gap-3.5 rounded-xl border border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 p-4 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
                                <div className="flex items-center gap-2">
                                    <div className="rounded-md bg-primary/10 p-1.5 text-primary">
                                        <ArrowRightLeftIcon className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold tracking-wider text-foreground uppercase">Translasi Gateway (Short URL &rarr; Target Backend Asli)</h4>
                                        <p className="text-[11px] text-muted-foreground">Pemetaan dari request masuk client ke URL &amp; Token asli tujuan backend</p>
                                    </div>
                                </div>
                                <Badge variant="outline" className="font-mono text-[10px]">
                                    {log.http_method} Translation
                                </Badge>
                            </div>

                            <Tabs defaultValue="inbound" className="w-full min-w-0">
                                <TabsList className="grid w-full grid-cols-2">
                                    <TabsTrigger value="inbound">
                                        <GlobeIcon />
                                        1. Request Masuk (Inbound)
                                    </TabsTrigger>
                                    <TabsTrigger value="outbound">
                                        <ServerIcon />
                                        2. Target Backend (Outbound)
                                    </TabsTrigger>
                                </TabsList>

                                <TabsContent value="inbound" className="min-w-0">
                                    {(() => {
                                        const origin = typeof window !== 'undefined' ? window.location.origin : '';
                                        const pathSuffix = `${log.sub_path ? `/${log.sub_path}` : ''}${log.query_string ? `?${log.query_string}` : ''}`;
                                        const inboundUrl = `${origin}/api/${itemShort.short_url}${pathSuffix}`;
                                        const curlOrigin = origin || 'https://short-url.test';
                                        const inboundCurl = `curl -k -X ${log.http_method} "${curlOrigin}/api/${itemShort.short_url}${pathSuffix}" \\\n  -H "Authorization: Bearer ${itemShort.short_token ?? 'YOUR_SHORT_TOKEN'}" \\\n  -H "Accept: application/json"`;

                                        return (
                                            <GatewayTranslationPanel
                                                icon={<GlobeIcon className="h-3.5 w-3.5" />}
                                                title="1. Request Masuk (Client Gateway)"
                                                titleClassName="text-blue-600 dark:text-blue-400"
                                                badgeLabel="Inbound"
                                                badgeClassName="border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                                urlLabel="Gateway Calling URL:"
                                                copyUrl={inboundUrl}
                                                urlContent={
                                                    <>
                                                        <span className="text-muted-foreground">{origin}/api/</span>
                                                        <span className="font-semibold text-primary">{itemShort.short_url}</span>
                                                        {log.sub_path ? `/${log.sub_path}` : ''}
                                                        {log.query_string ? <span className="text-muted-foreground">?{log.query_string}</span> : ''}
                                                    </>
                                                }
                                                tokenLabel="Client Bearer Token (short_token):"
                                                tokenIconClassName="text-amber-500"
                                                token={itemShort.short_token}
                                                tokenFallback="Tidak tersedia"
                                                curlLabel="Contoh cURL Gateway:"
                                                curlIconClassName="text-blue-500"
                                                curlCommand={inboundCurl}
                                            />
                                        );
                                    })()}
                                </TabsContent>

                                <TabsContent value="outbound" className="min-w-0">
                                    {(() => {
                                        const pathSuffix = `${log.sub_path ? `/${log.sub_path}` : ''}${log.query_string ? `?${log.query_string}` : ''}`;
                                        const fallbackUrl = itemShort.master_url?.original_url ? `${itemShort.master_url.original_url}${pathSuffix}` : null;
                                        const targetUrl = log.target_url ?? fallbackUrl;
                                        const outboundCurl = `curl -k -X ${log.http_method} "${targetUrl ?? ''}" \\\n  -H "Authorization: Bearer ${itemShort.master_url?.original_token ?? 'ORIGINAL_TOKEN'}" \\\n  -H "Accept: application/json"`;

                                        return (
                                            <GatewayTranslationPanel
                                                icon={<ServerIcon className="h-3.5 w-3.5" />}
                                                title="2. Diteruskan ke (Original Target Backend)"
                                                titleClassName="text-emerald-600 dark:text-emerald-400"
                                                badgeLabel="Outbound Target"
                                                badgeClassName="border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                                urlLabel="Original Destination URL:"
                                                copyUrl={targetUrl}
                                                urlContent={
                                                    log.target_url ??
                                                    (itemShort.master_url ? (
                                                        <>
                                                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">{itemShort.master_url.original_url}</span>
                                                            {log.sub_path ? `/${log.sub_path}` : ''}
                                                            {log.query_string ? <span className="text-muted-foreground">?{log.query_string}</span> : ''}
                                                        </>
                                                    ) : (
                                                        '-'
                                                    ))
                                                }
                                                tokenLabel="Original Bearer Token (original_token):"
                                                tokenIconClassName="text-emerald-500"
                                                token={itemShort.master_url?.original_token}
                                                tokenFallback="Tidak tersedia / Terproteksi"
                                                curlLabel="Contoh cURL Target Langsung:"
                                                curlIconClassName="text-emerald-500"
                                                curlCommand={outboundCurl}
                                            />
                                        );
                                    })()}
                                </TabsContent>
                            </Tabs>
                        </div>

                        {/* Request Info Grid */}
                        <div className="grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
                            <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border bg-card p-3">
                                <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">Sub Path yang Dipanggil</span>
                                <span className="font-mono font-semibold break-all text-foreground">{log.sub_path ? `/${log.sub_path}` : '(root path)'}</span>
                            </div>

                            <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border bg-card p-3">
                                <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">Full Request Path</span>
                                <span className="truncate font-mono text-foreground" title={log.request_path}>
                                    /{log.request_path}
                                    {log.query_string ? `?${log.query_string}` : ''}
                                </span>
                            </div>

                            {log.user_agent && (
                                <div className="flex flex-col gap-1.5 rounded-lg border bg-card p-3 md:col-span-2">
                                    <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">User Agent (Client)</span>
                                    <span className="font-mono text-[11px] break-all text-muted-foreground">{log.user_agent}</span>
                                </div>
                            )}
                        </div>

                        {/* Schema Payload Integration (if linked) */}
                        {log.schema_payload && (
                            <div className="flex items-start justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3.5">
                                <div className="flex items-start gap-2.5">
                                    <LayersIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                    <div>
                                        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary uppercase">Terkait Schema Payload</div>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Path: <code className="font-mono">/{log.schema_payload.sub_path}</code> ({log.schema_payload.http_method})
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Response Payload */}
                        <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    <LayersIcon className="h-3.5 w-3.5" />
                                    Response Payload (Isi Respons)
                                </span>
                                <div className="flex items-center gap-2">
                                    <Button variant="outline" size="sm" className="h-7 border-primary/30 text-xs text-primary hover:bg-primary/10" asChild>
                                        <Link href={itemSchemas(itemShort.id).url}>
                                            <LayersIcon className="mr-1.5 h-3.5 w-3.5" />
                                            Kelola Schema
                                        </Link>
                                    </Button>
                                    {log.response_payload && onOpenGenerateSchemaModal && (
                                        <Button
                                            variant="default"
                                            size="sm"
                                            className="h-7 bg-gradient-to-r from-primary to-indigo-600 text-xs text-primary-foreground shadow-sm hover:from-primary/90 hover:to-indigo-600/90"
                                            onClick={() => onOpenGenerateSchemaModal(log)}
                                        >
                                            <SparklesIcon className="mr-1.5 h-3.5 w-3.5" />
                                            Generate Schema
                                        </Button>
                                    )}
                                </div>
                            </div>
                            <FormattedJsonView raw={log.response_payload} />
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
