import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { dashboard, sandbox } from '@/routes';
import { logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { store as storeSchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SandboxResponseInspector } from '@/pages/sandbox/sandbox-response-inspector';
import { SandboxRequestTabs } from '@/pages/sandbox/sandbox-request-tabs';
import { SandboxEndpointToolbar } from '@/pages/sandbox/sandbox-endpoint-toolbar';
import { inferJsonSchema } from '@/lib/json-schema';
import { toast } from 'sonner';
import { FlaskConicalIcon, SendIcon, ServerIcon, ShieldCheckIcon, CheckCircle2Icon, RefreshCwIcon, HistoryIcon, SparklesIcon, ZapIcon } from 'lucide-react';
import type { ItemShort } from '@/types';
import { useSandboxStore } from '@/stores/use-sandbox-store';
import type { HttpMethod } from '@/stores/use-sandbox-store';
import GenerateSchemaModal from './sandbox-generate-schema-modal';
import { Input } from '@/components/ui/input';

const nowMs = (): number => performance.now();

type Props = {
    itemShorts: ItemShort[];
};

export default function Sandbox({ itemShorts }: Props) {
    const [now] = useState(() => Date.now());
    const {
        selectedItemId,
        method,
        shortCode,
        subPath,
        token,
        requestBody,
        autoSaveSchema,
        savedSchemaInfo,
        loading,
        setMethod,
        setShortCode,
        setSubPath,
        setAutoSaveSchema,
        setSavedSchemaInfo,
        setLoading,
        setResponse,
        setItemShorts,
        selectPreset,
        selectEndpoint,
        getSelectedItem,
        getCleanSubPath,
        getRequestUrlPath,
        getAvailableEndpoints,
        getActiveEndpointSchema,
        getSelectedEndpointValue,
    } = useSandboxStore();

    const [modalOpen, setModalOpen] = useState(false);

    useEffect(() => {
        setItemShorts(itemShorts);
    }, [itemShorts, setItemShorts]);

    const selectedItem = getSelectedItem();
    const cleanSubPath = getCleanSubPath();
    const requestUrlPath = getRequestUrlPath();
    const availableEndpoints = getAvailableEndpoints();
    const activeEndpointSchema = getActiveEndpointSchema();
    const selectedEndpointValue = getSelectedEndpointValue();

    const handleSelectEndpoint = (subPathVal: string, methodVal?: string) => {
        selectEndpoint(subPathVal, methodVal);
        toast.info(`Endpoint dipilih: ${methodVal || method} /${subPathVal || '(root)'}`);
    };

    const handleSendRequest = async (bypassCache: boolean = false) => {
        if (!shortCode) {
            alert('Silakan tentukan short code URL terlebih dahulu.');

            return;
        }

        setLoading(true);
        setSavedSchemaInfo(null);
        const startTime = nowMs();

        try {
            const headers: Record<string, string> = {
                Accept: 'application/json',
            };

            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            if (bypassCache) {
                headers['X-No-Cache'] = 'true';
            }

            if (['POST', 'PUT', 'PATCH'].includes(method)) {
                headers['Content-Type'] = 'application/json';
            }

            const fetchOptions: RequestInit = {
                method,
                headers,
            };

            if (['POST', 'PUT', 'PATCH'].includes(method) && requestBody) {
                fetchOptions.body = requestBody;
            }

            const res = await fetch(requestUrlPath, fetchOptions);
            const endTime = nowMs();
            const timeMs = Math.round(endTime - startTime);

            const resHeaders: Record<string, string> = {};
            res.headers.forEach((val, key) => {
                resHeaders[key] = val;
            });

            const text = await res.text();
            let isJson = false;
            let formattedBody = text;
            let parsedJson: unknown = null;

            try {
                parsedJson = JSON.parse(text);
                formattedBody = JSON.stringify(parsedJson, null, 2);
                isJson = true;
            } catch {
                isJson = false;
            }

            setResponse({
                status: res.status,
                statusText: res.statusText || (res.ok ? 'OK' : 'Error'),
                timeMs,
                headers: resHeaders,
                body: formattedBody,
                isJson,
            });

            // Automatically save endpoint (and response schema when enabled) to database if request succeeded (2xx)
            if (res.status >= 200 && res.status < 300 && selectedItem) {
                const endpointSubPath = cleanSubPath.split('?')[0].replace(/^\/+|\/+$/g, '');
                const alreadySavedEndpoint = (selectedItem.schema_payloads ?? []).some((sp) => {
                    const spClean = (sp.sub_path || '').split('?')[0].replace(/^\/+|\/+$/g, '');

                    return spClean === endpointSubPath && (sp.http_method || 'GET').toUpperCase() === method.toUpperCase();
                });

                const shouldSaveSchema = autoSaveSchema && isJson;

                if (shouldSaveSchema || !alreadySavedEndpoint) {
                    try {
                        const inferred = shouldSaveSchema ? inferJsonSchema(parsedJson) : null;
                        const label = endpointSubPath ? `Endpoint /${endpointSubPath}` : `Endpoint Root /${shortCode}`;

                        router.post(
                            storeSchemaPayload().url,
                            {
                                item_short_id: selectedItem.id,
                                sub_path: endpointSubPath,
                                http_method: method,
                                response_schema: inferred,
                                is_validated: shouldSaveSchema,
                                label,
                            } as Parameters<typeof router.post>[1],
                            {
                                preserveScroll: true,
                                preserveState: true,
                                onSuccess: () => {
                                    if (shouldSaveSchema) {
                                        setSavedSchemaInfo({ savedAt: new Date() });
                                        toast.success('Response Schema otomatis tersimpan ke database!', {
                                            description: `${method} /${endpointSubPath || '(root)'} tersimpan di tabel schema_payloads`,
                                        });
                                    } else {
                                        toast.success('Endpoint tersimpan ke database!', {
                                            description: `${method} /${endpointSubPath || '(root)'} ditambahkan ke Available Endpoints`,
                                        });
                                    }
                                },
                            },
                        );
                    } catch (schemaErr) {
                        console.error('Failed to infer or auto-save schema:', schemaErr);
                    }
                }
            }
        } catch (err: unknown) {
            const endTime = nowMs();
            const timeMs = Math.round(endTime - startTime);

            setResponse({
                status: 0,
                statusText: 'Network / Client Error',
                timeMs,
                headers: {},
                body: err instanceof Error ? err.message : 'Unknown connection error',
                isJson: false,
            });
        } finally {
            setLoading(false);
        }
    };

    const getMethodColor = (m: HttpMethod) => {
        switch (m) {
            case 'GET':
                return 'bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-900';
            case 'POST':
                return 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-900';
            case 'PUT':
                return 'bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-900';
            case 'PATCH':
                return 'bg-purple-500/10 text-purple-600 border-purple-200 dark:border-purple-900';
            case 'DELETE':
                return 'bg-rose-500/10 text-rose-600 border-rose-200 dark:border-rose-900';
        }
    };

    return (
        <>
            <Head title="Sandbox API Tester" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                            <FlaskConicalIcon className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">API Gateway Sandbox</h1>
                            <p className="mt-0.5 text-sm text-muted-foreground">Simulasi pemanggilan endpoint gateway dari Sistem Magang ke Sistem Rahasia</p>
                        </div>
                    </div>

                    {/* Quick Preset Selector & Log Button */}
                    {itemShorts.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-2">
                                <Label htmlFor="preset-select" className="text-xs whitespace-nowrap text-muted-foreground">
                                    Pilih Short URL:
                                </Label>
                                <select
                                    id="preset-select"
                                    value={selectedItemId}
                                    onChange={(e) => selectPreset(e.target.value)}
                                    className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs font-medium shadow-xs ring-offset-background focus:ring-2 focus:ring-primary focus:outline-none"
                                >
                                    {itemShorts.map((item) => (
                                        <option key={item.id} value={item.id.toString()}>
                                            /{item.short_url} &mdash; {item.short_name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {selectedItem && (
                                <Button variant="outline" size="sm" className="h-9 text-xs" asChild>
                                    <Link href={itemLogs(selectedItem.id).url}>
                                        <HistoryIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                                        Log / Riwayat
                                    </Link>
                                </Button>
                            )}
                        </div>
                    )}
                </div>

                {/* Target Mapping Info Banner */}
                {selectedItem && selectedItem.master_url && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 px-4 py-3 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                            <ShieldCheckIcon className="h-4 w-4 shrink-0 text-primary" />
                            <span>
                                Gateway <strong className="font-mono text-primary">/{selectedItem.short_url}</strong> akan mem-proxy ke:{' '}
                                <strong className="font-semibold text-foreground">{selectedItem.master_url.original_name}</strong> (
                                <code className="text-muted-foreground">{selectedItem.master_url.original_url}</code>)
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1">
                                <span className="font-medium text-muted-foreground">Metode:</span>
                                {selectedItem.allow_method && selectedItem.allow_method.length > 0 ? (
                                    selectedItem.allow_method.map((m) => (
                                        <Badge key={m} variant="secondary" className="px-1.5 py-0 font-mono text-[10px]">
                                            {m}
                                        </Badge>
                                    ))
                                ) : (
                                    <Badge variant="secondary" className="px-1.5 py-0 font-mono text-[10px]">
                                        ALL
                                    </Badge>
                                )}
                            </div>
                            {selectedItem.expired_at && (
                                <Badge variant={new Date(selectedItem.expired_at).getTime() < now ? 'destructive' : 'secondary'}>
                                    {new Date(selectedItem.expired_at).getTime() < now ? 'Status: Expired' : 'Status: Active'}
                                </Badge>
                            )}
                            <Button variant="outline" size="sm" className="h-6 px-2 text-[11px]" asChild>
                                <Link href={itemLogs(selectedItem.id).url}>
                                    <HistoryIcon className="mr-1 h-3 w-3 text-primary" />
                                    Buka Log Lengkap
                                </Link>
                            </Button>
                        </div>
                    </div>
                )}

                {/* Request Builder & Response Grid */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    {/* Left Column: Request Configuration (7 cols) */}
                    <div className="flex flex-col gap-4 lg:col-span-7">
                        <div className="rounded-xl border bg-card p-5 shadow-sm">
                            {/* URL & Method Bar */}
                            <div className="flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Endpoint Gateway</Label>
                                    <span className="inline-flex items-center gap-1.5 rounded border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                                        <ServerIcon className="h-3 w-3" />
                                        Mode: Real / Target Server
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 items-end gap-2">
                                    <Select value={method} onValueChange={(val) => setMethod(val as HttpMethod)}>
                                        <SelectTrigger className={`w-full ${getMethodColor(method)}`}>
                                            <SelectValue placeholder="Select a method" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="GET">GET</SelectItem>
                                            <SelectItem value="POST">POST</SelectItem>
                                            <SelectItem value="PUT">PUT</SelectItem>
                                            <SelectItem value="PATCH">PATCH</SelectItem>
                                            <SelectItem value="DELETE">DELETE</SelectItem>
                                        </SelectContent>
                                    </Select>

                                    {/* Path & Sub-path Input */}
                                    <Input value={shortCode} onChange={(e) => setShortCode(e.target.value)} placeholder="short_code" title="Short code" />
                                    <Input
                                        type="text"
                                        value={subPath}
                                        onChange={(e) => setSubPath(e.target.value)}
                                        placeholder="sub-path?query=1"
                                        className="flex-1 bg-transparent px-1 font-mono text-xs text-foreground focus:outline-none"
                                        title="Sub-path atau query opsional"
                                    />

                                    {/* Select Endpoint Dropdown */}
                                    {availableEndpoints.length > 0 && (
                                        <Select
                                            value={selectedEndpointValue}
                                            onValueChange={(val) => {
                                                if (!val) return;

                                                const idx = parseInt(val, 10);
                                                const ep = availableEndpoints[idx];

                                                if (ep) {
                                                    handleSelectEndpoint(ep.sub_path, ep.method);
                                                }
                                            }}
                                        >
                                            <SelectTrigger className="w-full" title="Pilih endpoint yang sudah terdaftar di schema / whitelist">
                                                <SelectValue placeholder={`Pilih Endpoint (${availableEndpoints.length})...`} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {availableEndpoints.map((ep, idx) => {
                                                    return (
                                                        <SelectItem key={`${ep.method}-${ep.sub_path}-${idx}`} value={String(idx)} className="text-xs">
                                                            <div className="flex items-center gap-1.5 truncate">
                                                                <span className="font-mono text-[11px] font-semibold">[{ep.method}]</span>
                                                                <span>/{ep.sub_path || '(root)'}</span>
                                                                {ep.label && <span className="truncate text-muted-foreground">— {ep.label}</span>}
                                                            </div>
                                                        </SelectItem>
                                                    );
                                                })}
                                            </SelectContent>
                                        </Select>
                                    )}

                                    {/* Send Buttons */}
                                    {activeEndpointSchema?.is_cache ? (
                                        <div className="flex w-full shrink-0 items-center gap-1.5 sm:w-auto">
                                            {/* Normal Send (Bypass / Tidak di-cache database) */}
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => handleSendRequest(true)}
                                                disabled={loading}
                                                className="h-9 flex-1 text-xs font-semibold shadow-xs sm:flex-initial"
                                                title="Kirim request langsung ke backend (tanpa membaca / menyimpan ke cache database)"
                                            >
                                                {loading ? (
                                                    <>
                                                        <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                                        Mengirim...
                                                    </>
                                                ) : (
                                                    <>
                                                        <SendIcon className="mr-1.5 h-3.5 w-3.5" />
                                                        Kirim (No Cache)
                                                    </>
                                                )}
                                            </Button>

                                            {/* Orange Send (Otomatis disimpan di Cache Database) */}
                                            <Button
                                                type="button"
                                                onClick={() => handleSendRequest(false)}
                                                disabled={loading}
                                                className="h-9 flex-1 bg-amber-600 text-xs font-semibold text-white shadow-xs hover:bg-amber-700 sm:flex-initial dark:bg-amber-600 dark:hover:bg-amber-700"
                                                title="Kirim request dengan fitur Cache aktif (respon otomatis disimpan dan disajikan dari database cache server)"
                                            >
                                                {loading ? (
                                                    <>
                                                        <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                                        Mengirim...
                                                    </>
                                                ) : (
                                                    <>
                                                        <ZapIcon className="mr-1.5 h-3.5 w-3.5 fill-amber-200 text-amber-100" />
                                                        Kirim (Cache DB)
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    ) : (
                                        <Button
                                            type="button"
                                            onClick={() => handleSendRequest(false)}
                                            disabled={loading}
                                            className="w-full shrink-0 font-semibold shadow-xs sm:w-auto"
                                            title="Kirim request langsung ke endpoint API"
                                        >
                                            {loading ? (
                                                <>
                                                    <RefreshCwIcon className="mr-2 h-4 w-4 animate-spin" />
                                                    Mengirim...
                                                </>
                                            ) : (
                                                <>
                                                    <SendIcon className="mr-2 h-4 w-4" />
                                                    Kirim
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </div>

                                {/* Quick Endpoint Badges/Pills */}
                                <SandboxEndpointToolbar />

                                {/* Auto-save Schema Toggle & Feedback */}
                                <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2 text-xs">
                                    <div className="flex items-center gap-2">
                                        <Checkbox id="auto-save-schema" checked={autoSaveSchema} onCheckedChange={(c) => setAutoSaveSchema(Boolean(c))} />
                                        <label htmlFor="auto-save-schema" className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground select-none hover:text-foreground">
                                            <SparklesIcon className="h-3.5 w-3.5 text-primary" />
                                            Otomatis simpan <span className="font-semibold text-foreground">Response Schema</span> ke database saat request sukses (2xx)
                                        </label>
                                    </div>
                                    {savedSchemaInfo && (
                                        <span className="flex items-center gap-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                                            <CheckCircle2Icon className="h-3.5 w-3.5" />
                                            Schema tersimpan ({savedSchemaInfo.savedAt.toLocaleTimeString('id-ID')})
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Request Config Tabs (Headers, Body, cURL) */}
                            <SandboxRequestTabs />
                        </div>
                    </div>

                    {/* Right Column: Live Response Inspector (5 cols) */}
                    <div className="flex flex-col gap-4 lg:col-span-5">
                        <SandboxResponseInspector onOpenGenerateSchema={() => setModalOpen(true)} />
                    </div>
                </div>
            </div>

            {/* Generate Schema Payload Modal */}
            {modalOpen && <GenerateSchemaModal onOpenChange={setModalOpen} />}
        </>
    );
}

Sandbox.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Sandbox', href: sandbox().url },
    ],
};
