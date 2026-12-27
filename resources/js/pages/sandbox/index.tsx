import { Head, Link, router } from '@inertiajs/react';
import { CheckCircle2Icon, HistoryIcon, RefreshCwIcon, SendIcon, ServerIcon, ShieldCheckIcon, SparklesIcon, ZapIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import SandboxController from '@/actions/App/Http/Controllers/SandboxController';
import { store as storeSchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { playSfx } from '@/components/evangelion/sfx';
import { EvaStatusPlate } from '@/components/evangelion/sync/status-plate';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaInput } from '@/components/evangelion/input';
import { EvaSelect, EvaSelectContent, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { Label } from '@/components/ui/label';
import { inferJsonSchema } from '@/lib/json-schema';
import { nowMs } from '@/lib/utils';
import { SandboxEndpointToolbar } from '@/pages/sandbox/sandbox-endpoint-toolbar';
import { SandboxRequestTabs } from '@/pages/sandbox/sandbox-request-tabs';
import { SandboxResponseInspector } from '@/pages/sandbox/sandbox-response-inspector';
import { dashboard } from '@/routes';
import { useSandboxStore } from '@/stores/use-sandbox-store';
import type { HttpMethod } from '@/stores/use-sandbox-store';
import type { ItemShort } from '@/types';
import { EndpointCombobox } from './endpoint-combobox';
import GenerateSchemaModal from './sandbox-generate-schema-modal';
import { ShortCodeCombobox } from './short-code-combobox';
import { ShortUrlCombobox } from './short-url-combobox';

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
    const isSendDisabled = loading || !shortCode.trim() || (subPath.trim() === '' && !selectedEndpointValue);

    const handleSelectEndpoint = (subPathVal: string, methodVal?: string) => {
        selectEndpoint(subPathVal, methodVal);
        playSfx('select');
        toast.info(`Endpoint dipilih: ${methodVal || method} /${subPathVal || '(root)'}`);
    };

    const handleSendRequest = async (bypassCache: boolean = false) => {
        if (!shortCode) {
            playSfx('alert');
            alert('Silakan tentukan short code URL terlebih dahulu.');

            return;
        }

        playSfx('cut');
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
            playSfx(res.ok ? 'confirm' : 'alert');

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
            playSfx('alert');
        } finally {
            setLoading(false);
        }
    };

    const getMethodColor = (m: HttpMethod) => {
        switch (m) {
            case 'GET':
                return 'text-blue-400 border-blue-500/40';
            case 'POST':
                return 'text-emerald-400 border-emerald-500/40';
            case 'PUT':
                return 'text-amber-400 border-amber-500/40';
            case 'PATCH':
                return 'text-purple-400 border-purple-500/40';
            case 'DELETE':
                return 'text-rose-400 border-rose-500/40';
        }
    };

    return (
        <>
            <Head title="Sandbox API Tester" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6" style={{ background: 'var(--eu-bg)', color: 'var(--eu-ink)' }}>
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center" style={{ border: '1.5px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <EvaStatusPlate tone="ok" label="API SANDBOX" labelJp="試験環境" live={false} />
                            <span className="eu-badge" data-variant="blue">
                                LIVE TESTER
                            </span>
                        </div>
                        <h1 className="text-2xl font-extrabold tracking-tight uppercase" style={{ fontFamily: 'var(--eva-mincho), serif', color: 'var(--eu-ink)' }}>
                            API Gateway Sandbox
                        </h1>
                        <p className="text-xs sm:text-sm" style={{ color: 'var(--eu-muted)', fontFamily: 'var(--eva-geist), sans-serif' }}>
                            Simulasi pemanggilan endpoint gateway dari Sistem Magang ke Sistem Rahasia
                        </p>
                    </div>

                    {/* Quick Preset Selector & Log Button */}
                    {itemShorts.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-2">
                                <Label htmlFor="preset-select" className="text-xs whitespace-nowrap" style={{ color: 'var(--eu-muted)' }}>
                                    Pilih Short URL:
                                </Label>
                                <ShortUrlCombobox id="preset-select" items={itemShorts} selectedId={selectedItemId} onSelect={selectPreset} />
                            </div>
                            {selectedItem && (
                                <Link href={itemLogs(selectedItem.id).url} className="eu-btn">
                                    <HistoryIcon className="size-3.5" style={{ color: 'var(--eu-accent)' }} />
                                    Log / Riwayat
                                </Link>
                            )}
                        </div>
                    )}
                </div>

                {/* Target Mapping Info Banner */}
                {selectedItem && selectedItem.master_url && (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface-2)' }}>
                        <div className="flex flex-wrap items-center gap-2">
                            <ShieldCheckIcon className="size-4 shrink-0" style={{ color: 'var(--eu-accent)' }} />
                            <span>
                                Gateway <strong style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>/{selectedItem.short_url}</strong> akan mem-proxy ke:{' '}
                                <strong className="font-semibold" style={{ color: 'var(--eu-ink)' }}>
                                    {selectedItem.master_url.original_name}
                                </strong>{' '}
                                (<code style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-muted)' }}>{selectedItem.master_url.original_url}</code>)
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1">
                                <span className="font-medium" style={{ color: 'var(--eu-muted)' }}>
                                    Metode:
                                </span>
                                {selectedItem.allow_method && selectedItem.allow_method.length > 0 ? (
                                    selectedItem.allow_method.map((m) => (
                                        <span key={m} className="eu-badge">
                                            {m}
                                        </span>
                                    ))
                                ) : (
                                    <span className="eu-badge">ALL</span>
                                )}
                            </div>
                            {selectedItem.expired_at && (
                                <span className="eu-badge" data-variant={new Date(selectedItem.expired_at).getTime() < now ? 'emergency' : 'mint'}>
                                    {new Date(selectedItem.expired_at).getTime() < now ? 'Status: Expired' : 'Status: Active'}
                                </span>
                            )}
                            <Link href={itemLogs(selectedItem.id).url} className="eu-btn" style={{ padding: '4px 10px', fontSize: '11px' }}>
                                <HistoryIcon className="size-3" style={{ color: 'var(--eu-accent)' }} />
                                Buka Log Lengkap
                            </Link>
                        </div>
                    </div>
                )}

                {/* Request Builder & Response Grid */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    {/* Left Column: Request Configuration (7 cols) */}
                    <div className="flex flex-col gap-4 lg:col-span-7">
                        <div className="p-5" style={{ border: '1px solid var(--eu-border)', background: 'var(--eu-surface)' }}>
                            {/* URL & Method Bar */}
                            <div className="flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs font-semibold tracking-widest uppercase" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-accent)' }}>
                                        ENDPOINT GATEWAY
                                    </Label>
                                    <span className="eu-badge" data-variant="blue">
                                        <ServerIcon className="mr-1 size-3" />
                                        Mode: Real / Target Server
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 items-end gap-2">
                                    <EvaSelect value={method} onValueChange={(val) => setMethod(val as HttpMethod)}>
                                        <EvaSelectTrigger className={`w-full font-mono ${getMethodColor(method)}`}>
                                            <EvaSelectValue placeholder="Select a method" />
                                        </EvaSelectTrigger>
                                        <EvaSelectContent>
                                            <EvaSelectItem value="GET">GET</EvaSelectItem>
                                            <EvaSelectItem value="POST">POST</EvaSelectItem>
                                            <EvaSelectItem value="PUT">PUT</EvaSelectItem>
                                            <EvaSelectItem value="PATCH">PATCH</EvaSelectItem>
                                            <EvaSelectItem value="DELETE">DELETE</EvaSelectItem>
                                        </EvaSelectContent>
                                    </EvaSelect>

                                    {/* Path & Sub-path Input */}
                                    <ShortCodeCombobox items={itemShorts} shortCode={shortCode} onInputChange={setShortCode} onSelectItem={selectPreset} />
                                    <EvaInput
                                        type="text"
                                        value={subPath}
                                        onChange={(e) => setSubPath(e.target.value)}
                                        placeholder="sub-path?query=1"
                                        className="font-mono text-xs"
                                        title="Sub-path atau query opsional"
                                    />

                                    {/* Select Endpoint Combobox */}
                                    {availableEndpoints.length > 0 && <EndpointCombobox endpoints={availableEndpoints} selectedValue={selectedEndpointValue} onSelect={handleSelectEndpoint} />}

                                    {/* Send Buttons */}
                                    {activeEndpointSchema?.is_cache ? (
                                        <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
                                            {/* Normal Send (Bypass / Tidak di-cache database) */}
                                            <EvaButton
                                                type="button"
                                                variant="monolith"
                                                onClick={() => handleSendRequest(true)}
                                                disabled={isSendDisabled}
                                                className="flex-1 justify-center sm:flex-initial"
                                                title="Kirim request langsung ke backend (tanpa membaca / menyimpan ke cache database)"
                                            >
                                                {loading ? (
                                                    <>
                                                        <RefreshCwIcon className="size-3.5 animate-spin" />
                                                        Mengirim...
                                                    </>
                                                ) : (
                                                    <>
                                                        <SendIcon className="size-3.5" />
                                                        Kirim (No Cache)
                                                    </>
                                                )}
                                            </EvaButton>

                                            {/* Primary Send (Otomatis disimpan di Cache Database) */}
                                            <EvaButton
                                                type="button"
                                                variant="primary"
                                                onClick={() => handleSendRequest(false)}
                                                disabled={isSendDisabled}
                                                className="flex-1 justify-center sm:flex-initial"
                                                title="Kirim request dengan fitur Cache aktif (respon otomatis disimpan dan disajikan dari database cache server)"
                                            >
                                                {loading ? (
                                                    <>
                                                        <RefreshCwIcon className="size-3.5 animate-spin" />
                                                        Mengirim...
                                                    </>
                                                ) : (
                                                    <>
                                                        <ZapIcon className="size-3.5" />
                                                        Kirim (Cache DB)
                                                    </>
                                                )}
                                            </EvaButton>
                                        </div>
                                    ) : (
                                        <EvaButton
                                            type="button"
                                            variant="primary"
                                            onClick={() => handleSendRequest(false)}
                                            disabled={isSendDisabled}
                                            className="w-full shrink-0 justify-center sm:w-auto"
                                            title="Kirim request langsung ke endpoint API"
                                        >
                                            {loading ? (
                                                <>
                                                    <RefreshCwIcon className="size-4 animate-spin" />
                                                    Mengirim...
                                                </>
                                            ) : (
                                                <>
                                                    <SendIcon className="size-4" />
                                                    Kirim
                                                </>
                                            )}
                                        </EvaButton>
                                    )}
                                </div>

                                {/* Quick Endpoint Badges/Pills */}
                                <SandboxEndpointToolbar />

                                {/* Auto-save Schema Toggle & Feedback */}
                                <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2 text-xs">
                                    <div className="flex items-center gap-2">
                                        <EvaCheckbox id="auto-save-schema" checked={autoSaveSchema} onCheckedChange={(c) => setAutoSaveSchema(Boolean(c))} />
                                        <label
                                            htmlFor="auto-save-schema"
                                            className="flex cursor-pointer items-center gap-1.5 text-xs select-none hover:text-[var(--eu-ink)]"
                                            style={{ color: 'var(--eu-muted)' }}
                                        >
                                            <SparklesIcon className="size-3.5" style={{ color: 'var(--eu-accent)' }} />
                                            Otomatis simpan{' '}
                                            <span className="font-semibold" style={{ color: 'var(--eu-ink)' }}>
                                                Response Schema
                                            </span>{' '}
                                            ke database saat request sukses (2xx)
                                        </label>
                                    </div>
                                    {savedSchemaInfo && (
                                        <span className="flex items-center gap-1 text-[11px]" style={{ fontFamily: 'var(--eva-mono), monospace', color: 'var(--eu-mint)' }}>
                                            <CheckCircle2Icon className="size-3.5" />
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
        { title: 'Sandbox', href: SandboxController.index().url },
    ],
};
