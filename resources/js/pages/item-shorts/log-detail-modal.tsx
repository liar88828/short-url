import { Link } from '@inertiajs/react';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import { schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/copy-button';
import
    {
        Dialog,
        DialogContent,
        DialogHeader,
        DialogTitle,
        DialogDescription,
    } from '@/components/ui/dialog';
import
    {
        ArrowRightLeftIcon,
        CheckCircle2Icon,
        ClockIcon,
        GlobeIcon,
        HistoryIcon,
        KeyIcon,
        LayersIcon,
        ServerIcon,
        ShieldAlertIcon,
        SparklesIcon,
        TerminalIcon,
        XCircleIcon,
        RefreshCwIcon,
    } from 'lucide-react';
import type { ItemShort } from '@/types';

export interface SchemaPayload
{
    id: number;
    sub_path: string;
    http_method: string;
    mock_enabled?: boolean;
    is_mock_enabled?: boolean;
    use_faker?: boolean;
    mock_faker?: unknown | null;
    mock_status_code: number;
    mock_response: string | null;
}

export interface UrlAccessLog
{
    id: number;
    item_short_id: number | null;
    short_url: string;
    sub_path: string | null;
    http_method: string;
    target_url: string | null;
    request_path: string;
    query_string: string | null;
    ip_address: string | null;
    user_agent: string | null;
    response_status: number | null;
    response_payload: string | null;
    failure_reason: string | null;
    duration_ms: number | null;
    schema_payload_id: number | null;
    accessed_at: string;
    schema_payload?: SchemaPayload | null;
}

export function MethodBadge ( { method }: { method: string } )
{
    const m = method.toUpperCase();
    const colors: Record<string, string> = {
        GET: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
        POST: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
        PUT: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
        PATCH: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
        DELETE: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    };

    return (
        <span
            className={ `inline-flex items-center font-mono text-[11px] font-semibold px-2 py-0.5 rounded border ${ colors[ m ] ?? 'bg-muted text-muted-foreground border-border'
                }` }
        >
            { m }
        </span>
    );
}

export function StatusBadge ( { status, failureReason }: { status: number | null; failureReason: string | null } )
{
    if ( !status && failureReason )
    {
        return (
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                <XCircleIcon className="h-3 w-3" />
                Auth Failed
            </span>
        );
    }

    if ( !status )
    {
        return (
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-0.5 rounded bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border border-zinc-500/20">
                No Status
            </span>
        );
    }

    if ( status >= 200 && status < 300 )
    {
        return (
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2Icon className="h-3 w-3" />
                { status } OK
            </span>
        );
    }

    if ( status >= 300 && status < 400 )
    {
        return (
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                { status } Redirect
            </span>
        );
    }

    if ( status >= 400 && status < 500 )
    {
        return (
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <ShieldAlertIcon className="h-3 w-3" />
                { status } Error
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            <XCircleIcon className="h-3 w-3" />
            { status } Server Error
        </span>
    );
}

export function FormattedJsonView ( { raw }: { raw: string | null } )
{
    if ( !raw )
    {
        return <span className="text-muted-foreground italic text-xs">Tidak ada payload respons (empty response body).</span>;
    }

    try
    {
        const parsed = JSON.parse( raw );
        const formatted = JSON.stringify( parsed, null, 2 );
        return (
            <div className="relative">
                <div className="absolute right-2 top-2 z-10">
                    <CopyButton text={ formatted } label="Salin JSON" />
                </div>
                <pre className="bg-zinc-950 text-zinc-200 dark:bg-zinc-900 overflow-x-auto rounded-lg p-4 font-mono text-xs max-h-[380px] leading-relaxed">
                    { formatted }
                </pre>
            </div>
        );
    } catch
    {
        return (
            <div className="relative">
                <div className="absolute right-2 top-2 z-10">
                    <CopyButton text={ raw } label="Salin Teks" />
                </div>
                <pre className="bg-zinc-950 text-zinc-200 dark:bg-zinc-900 overflow-x-auto rounded-lg p-4 font-mono text-xs max-h-[380px] leading-relaxed">
                    { raw }
                </pre>
            </div>
        );
    }
}

export interface LogDetailModalProps
{
    log: UrlAccessLog | null;
    itemShort: ItemShort;
    onClose: () => void;
    onOpenGenerateSchemaModal?: ( log: UrlAccessLog ) => void;
}

export function LogDetailModal ( { log: initialLog, itemShort, onClose, onOpenGenerateSchemaModal }: LogDetailModalProps )
{
    const shouldFetch = Boolean( initialLog?.id && itemShort?.id );
    const { data, isValidating } = useSWR<{ log: UrlAccessLog }>(
        shouldFetch ? `/item-shorts/${ itemShort.id }/logs/${ initialLog?.id }` : null,
        fetcher,
        {
            fallbackData: initialLog ? { log: initialLog } : undefined,
            revalidateOnFocus: false,
        }
    );

    const log = data?.log ?? initialLog;

    return (
        <Dialog open={ log !== null } onOpenChange={ ( open ) => !open && onClose() }>
            <DialogContent className="min-w-5xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        <HistoryIcon className="h-5 w-5 text-primary" />
                        <DialogTitle className="text-lg flex items-center gap-2">
                            Detail Log Request #{ log?.id }
                            { isValidating && (
                                <RefreshCwIcon className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                            ) }
                        </DialogTitle>
                    </div>
                    <DialogDescription>
                        Dicatat pada { log?.accessed_at ? new Date( log.accessed_at ).toLocaleString( 'id-ID' ) : '-' }
                    </DialogDescription>
                </DialogHeader>

                { log && (
                    <div className="flex flex-col gap-5 pt-2">
                        {/* Status & Method row */ }
                        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border bg-muted/40">
                            <div className="flex items-center gap-2">
                                <MethodBadge method={ log.http_method } />
                                <StatusBadge status={ log.response_status } failureReason={ log.failure_reason } />
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1 font-mono">
                                    <ClockIcon className="h-3.5 w-3.5" />
                                    { log.duration_ms !== null ? `${ log.duration_ms } ms` : '-' }
                                </span>
                                <span>•</span>
                                <span className="font-mono">{ log.ip_address ?? 'IP unknown' }</span>
                            </div>
                        </div>

                        {/* Failure Reason Alert */ }
                        { log.failure_reason && (
                            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive text-sm flex items-start gap-2.5">
                                <ShieldAlertIcon className="h-4 w-4 mt-0.5 shrink-0" />
                                <div>
                                    <div className="font-semibold text-xs uppercase tracking-wider">Alasan Penolakan / Kegagalan</div>
                                    <div className="text-sm mt-0.5">{ log.failure_reason }</div>
                                </div>
                            </div>
                        ) }

                        {/* Gateway Translation View (Short URL & Token -> Target Original URL & Token) */ }
                        <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 p-4 flex flex-col gap-3.5 shadow-sm">
                            <div className="flex items-center justify-between border-b pb-2.5">
                                <div className="flex items-center gap-2">
                                    <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                                        <ArrowRightLeftIcon className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                                            Translasi Gateway (Short URL &rarr; Target Backend Asli)
                                        </h4>
                                        <p className="text-[11px] text-muted-foreground">
                                            Pemetaan dari request masuk client ke URL &amp; Token asli tujuan backend
                                        </p>
                                    </div>
                                </div>
                                <Badge variant="outline" className="text-[10px] font-mono">
                                    { log.http_method } Translation
                                </Badge>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {/* 1. INBOUND: Client / Short Gateway */ }
                                <div className="rounded-lg border bg-muted/30 p-3.5 flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                                            <GlobeIcon className="h-3.5 w-3.5" />
                                            1. Request Masuk (Client Gateway)
                                        </span>
                                        <Badge variant="secondary" className="text-[10px] bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20">
                                            Inbound
                                        </Badge>
                                    </div>

                                    {/* Inbound Short Gateway URL */ }
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                            <span>Gateway Calling URL:</span>
                                            <CopyButton
                                                text={ `${ typeof window !== 'undefined' ? window.location.origin : '' }/api/${ itemShort.short_url }${ log.sub_path ? `/${ log.sub_path }` : '' }${ log.query_string ? `?${ log.query_string }` : '' }` }
                                                label="Salin URL"
                                            />
                                        </div>
                                        <div className="bg-background rounded-md px-3 py-2 font-mono text-xs text-foreground break-all border">
                                            <span className="text-muted-foreground">{ typeof window !== 'undefined' ? window.location.origin : '' }/api/</span>
                                            <span className="font-semibold text-primary">{ itemShort.short_url }</span>
                                            { log.sub_path ? `/${ log.sub_path }` : '' }
                                            { log.query_string ? <span className="text-muted-foreground">?{ log.query_string }</span> : '' }
                                        </div>
                                    </div>

                                    {/* Inbound Client Token */ }
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                            <span className="flex items-center gap-1">
                                                <KeyIcon className="h-3 w-3 text-amber-500" />
                                                Client Bearer Token (short_token):
                                            </span>
                                            { itemShort.short_token && <CopyButton text={ itemShort.short_token } label="Salin Token" /> }
                                        </div>
                                        <div className="bg-background rounded-md px-3 py-2 font-mono text-xs text-foreground break-all border">
                                            { itemShort.short_token ?? <span className="text-muted-foreground italic">Tidak tersedia</span> }
                                        </div>
                                    </div>

                                    {/* Inbound cURL Sample */ }
                                    { ( () =>
                                    {
                                        const origin = typeof window !== 'undefined' ? window.location.origin : 'https://short-url.test';
                                        const inboundUrl = `${ origin }/api/${ itemShort.short_url }${ log.sub_path ? `/${ log.sub_path }` : '' }${ log.query_string ? `?${ log.query_string }` : '' }`;
                                        const inboundCurl = `curl -k -X ${ log.http_method } "${ inboundUrl }" \\\n  -H "Authorization: Bearer ${ itemShort.short_token ?? 'YOUR_SHORT_TOKEN' }" \\\n  -H "Accept: application/json"`;

                                        return (
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                                    <span className="flex items-center gap-1">
                                                        <TerminalIcon className="h-3 w-3 text-blue-500" />
                                                        Contoh cURL Gateway:
                                                    </span>
                                                    <CopyButton text={ inboundCurl } label="Salin cURL" />
                                                </div>
                                                <pre className="bg-zinc-950 text-zinc-200 dark:bg-zinc-900 overflow-x-auto rounded-md p-2.5 font-mono text-[11px] leading-relaxed border border-zinc-800">
                                                    { inboundCurl }
                                                </pre>
                                            </div>
                                        );
                                    } )() }
                                </div>

                                {/* 2. OUTBOUND: Original Target Backend */ }
                                <div className="rounded-lg border bg-muted/30 p-3.5 flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                                            <ServerIcon className="h-3.5 w-3.5" />
                                            2. Diteruskan ke (Original Target Backend)
                                        </span>
                                        <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                                            Outbound Target
                                        </Badge>
                                    </div>

                                    {/* Outbound Target URL */ }
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                            <span>Original Destination URL:</span>
                                            { ( log.target_url || itemShort.master_url?.original_url ) && (
                                                <CopyButton
                                                    text={ log.target_url ?? `${ itemShort.master_url?.original_url }${ log.sub_path ? `/${ log.sub_path }` : '' }${ log.query_string ? `?${ log.query_string }` : '' }` }
                                                    label="Salin URL"
                                                />
                                            ) }
                                        </div>
                                        <div className="bg-background rounded-md px-3 py-2 font-mono text-xs text-foreground break-all border">
                                            { log.target_url ?? (
                                                itemShort.master_url ? (
                                                    <>
                                                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{ itemShort.master_url.original_url }</span>
                                                        { log.sub_path ? `/${ log.sub_path }` : '' }
                                                        { log.query_string ? <span className="text-muted-foreground">?{ log.query_string }</span> : '' }
                                                    </>
                                                ) : '-'
                                            ) }
                                        </div>
                                    </div>

                                    {/* Outbound Original Token */ }
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                            <span className="flex items-center gap-1">
                                                <KeyIcon className="h-3 w-3 text-emerald-500" />
                                                Original Bearer Token (original_token):
                                            </span>
                                            { itemShort.master_url?.original_token && (
                                                <CopyButton text={ itemShort.master_url.original_token } label="Salin Token" />
                                            ) }
                                        </div>
                                        <div className="bg-background rounded-md px-3 py-2 font-mono text-xs text-foreground break-all border">
                                            { itemShort.master_url?.original_token ?? <span className="text-muted-foreground italic">Tidak tersedia / Terproteksi</span> }
                                        </div>
                                    </div>

                                    {/* Outbound cURL Sample */ }
                                    { ( () =>
                                    {
                                        const targetUrl = log.target_url ?? `${ itemShort.master_url?.original_url ?? '' }${ log.sub_path ? `/${ log.sub_path }` : '' }${ log.query_string ? `?${ log.query_string }` : '' }`;
                                        const outboundCurl = `curl -k -X ${ log.http_method } "${ targetUrl }" \\\n  -H "Authorization: Bearer ${ itemShort.master_url?.original_token ?? 'ORIGINAL_TOKEN' }" \\\n  -H "Accept: application/json"`;

                                        return (
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                                    <span className="flex items-center gap-1">
                                                        <TerminalIcon className="h-3 w-3 text-emerald-500" />
                                                        Contoh cURL Target Langsung:
                                                    </span>
                                                    <CopyButton text={ outboundCurl } label="Salin cURL" />
                                                </div>
                                                <pre className="bg-zinc-950 text-zinc-200 dark:bg-zinc-900 overflow-x-auto rounded-md p-2.5 font-mono text-[11px] leading-relaxed border border-zinc-800">
                                                    { outboundCurl }
                                                </pre>
                                            </div>
                                        );
                                    } )() }
                                </div>
                            </div>
                        </div>

                        {/* Request Info Grid */ }
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div className="p-3 rounded-lg border bg-card flex flex-col gap-1.5">
                                <span className="text-muted-foreground font-medium uppercase tracking-wider text-[10px]">
                                    Sub Path yang Dipanggil
                                </span>
                                <span className="font-mono font-semibold text-foreground">
                                    { log.sub_path ? `/${ log.sub_path }` : '(root path)' }
                                </span>
                            </div>

                            <div className="p-3 rounded-lg border bg-card flex flex-col gap-1.5">
                                <span className="text-muted-foreground font-medium uppercase tracking-wider text-[10px]">
                                    Full Request Path
                                </span>
                                <span className="font-mono text-foreground truncate" title={ log.request_path }>
                                    /{ log.request_path }
                                    { log.query_string ? `?${ log.query_string }` : '' }
                                </span>
                            </div>

                            { log.user_agent && (
                                <div className="p-3 rounded-lg border bg-card flex flex-col gap-1.5 md:col-span-2">
                                    <span className="text-muted-foreground font-medium uppercase tracking-wider text-[10px]">
                                        User Agent (Client)
                                    </span>
                                    <span className="font-mono text-muted-foreground text-[11px] break-all">
                                        { log.user_agent }
                                    </span>
                                </div>
                            ) }
                        </div>

                        {/* Schema Payload / Mock Integration (if linked) */ }
                        { log.schema_payload && (
                            <div className="p-3.5 rounded-lg border border-primary/20 bg-primary/5 flex items-start justify-between gap-3">
                                <div className="flex items-start gap-2.5">
                                    <SparklesIcon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                                    <div>
                                        <div className="font-semibold text-xs text-primary uppercase tracking-wider flex items-center gap-2">
                                            Terkait Schema Payload Mock
                                            { ( log.schema_payload.is_mock_enabled || log.schema_payload.mock_enabled ) ? (
                                                log.schema_payload.use_faker || Boolean( log.schema_payload.mock_faker ) ? (
                                                    <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-[10px]">
                                                        Faker Mock Aktif
                                                    </Badge>
                                                ) : (
                                                    <Badge className="bg-indigo-500/10 text-indigo-600 border-indigo-500/20 text-[10px]">
                                                        Mock Response Aktif
                                                    </Badge>
                                                )
                                            ) : (
                                                <Badge variant="secondary" className="text-[10px]">Mock Non-Aktif</Badge>
                                            ) }
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                            Path: <code className="font-mono">/{ log.schema_payload.sub_path }</code> ({ log.schema_payload.http_method })
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) }

                        {/* Response Payload */ }
                        <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                    <LayersIcon className="h-3.5 w-3.5" />
                                    Response Payload (Isi Respons)
                                </span>
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10"
                                        asChild
                                    >
                                        <Link href={ itemSchemas( itemShort.id ).url }>
                                            <LayersIcon className="mr-1.5 h-3.5 w-3.5" />
                                            Kelola Schema
                                        </Link>
                                    </Button>
                                    { log.response_payload && onOpenGenerateSchemaModal && (
                                        <Button
                                            variant="default"
                                            size="sm"
                                            className="h-7 text-xs bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-600/90 text-primary-foreground shadow-sm"
                                            onClick={ () => onOpenGenerateSchemaModal( log ) }
                                        >
                                            <SparklesIcon className="mr-1.5 h-3.5 w-3.5" />
                                            Generate Schema &amp; Mock
                                        </Button>
                                    ) }
                                </div>
                            </div>
                            <FormattedJsonView raw={ log.response_payload } />
                        </div>
                    </div>
                ) }
            </DialogContent>
        </Dialog>
    );
}
