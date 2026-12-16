import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import type { ItemShort, SchemaPayload } from '@/types';
import { EvaBadge } from '@/components/evangelion/badge';
import { EvaButton } from '@/components/evangelion/button';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import { EvaSelect, EvaSelectContent, EvaSelectItem, EvaSelectTrigger, EvaSelectValue } from '@/components/evangelion/select';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/copy-button';
import { toast } from 'sonner';
import { inferJsonSchema } from '@/lib/json-schema';
import { CheckCircle2Icon, ExternalLinkIcon, FileCodeIcon, GlobeIcon, LayersIcon, PlusIcon, RefreshCwIcon, ShieldCheckIcon, SparklesIcon, TrashIcon, XIcon } from 'lucide-react';
import { store as storeSchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { schemas as itemSchemas, updateAllowedEndpoints } from '@/actions/App/Http/Controllers/ItemShortController';
import { useSchemaPayload } from '@/hooks/use-schema-payload';

interface AllowedEndpointsModalProps {
    item: ItemShort;
    open: boolean;
    onClose: () => void;
}

export function AllowedEndpointsModal({ item, open, onClose }: AllowedEndpointsModalProps) {
    const { deleteSchemaPayload } = useSchemaPayload();
    const [activeTab, setActiveTab] = useState<'list' | 'add' | 'whitelist'>('list');
    const [previewSchema, setPreviewSchema] = useState<SchemaPayload | null>(null);

    // Add endpoint form states
    const [newSubPath, setNewSubPath] = useState('');
    const [newMethod, setNewMethod] = useState('GET');
    const [newLabel, setNewLabel] = useState('');
    const [schemaInput, setSchemaInput] = useState('');
    const [isValidated, setIsValidated] = useState(true);
    const [savingSchema, setSavingSchema] = useState(false);

    // Whitelist states
    const [isRestricted, setIsRestricted] = useState<boolean>(Boolean(item.allow_endpoints && item.allow_endpoints.length > 0));
    const [endpoints, setEndpoints] = useState<string[]>(item.allow_endpoints ?? []);
    const [inputVal, setInputVal] = useState('');
    const [savingWhitelist, setSavingWhitelist] = useState(false);

    const resetNewForm = () => {
        setNewSubPath('');
        setNewMethod('GET');
        setNewLabel('');
        setSchemaInput('');
        setIsValidated(true);
    };

    const [prevItem, setPrevItem] = useState(item);

    if (item !== prevItem) {
        setPrevItem(item);
        setIsRestricted(Boolean(item.allow_endpoints && item.allow_endpoints.length > 0));
        setEndpoints(item.allow_endpoints ?? []);
        setInputVal('');
        setActiveTab('list');
        setPreviewSchema(null);
        resetNewForm();
    }

    const handleAutoInferFromSample = (sampleJsonStr: string) => {
        try {
            const parsed = JSON.parse(sampleJsonStr);
            const schema = inferJsonSchema(parsed);
            const schemaStr = JSON.stringify(schema, null, 2);
            setSchemaInput(schemaStr);
            toast.success('JSON Schema berhasil digenerate!');
        } catch {
            toast.error('Sample JSON tidak valid.');
        }
    };

    const handleSaveNewEndpoint = () => {
        let parsedSchema: Record<string, unknown> | null = null;

        try {
            if (schemaInput.trim()) {
                parsedSchema = JSON.parse(schemaInput);
            }
        } catch {
            toast.error('JSON Schema tidak valid. Mohon periksa sintaks JSON.');

            return;
        }

        setSavingSchema(true);
        router.post(
            storeSchemaPayload().url,
            {
                item_short_id: item.id,
                sub_path: newSubPath,
                http_method: newMethod,
                response_schema: parsedSchema,
                is_validated: isValidated,
                label: newLabel || null,
            } as Parameters<typeof router.post>[1],
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSavingSchema(false);
                    toast.success('Endpoint & Response Schema berhasil disimpan ke database!');
                    resetNewForm();
                    setActiveTab('list');
                },
                onError: (errs) => {
                    setSavingSchema(false);
                    const first = Object.values(errs)[0] as string;
                    toast.error(first || 'Gagal menyimpan endpoint & schema.');
                },
            },
        );
    };

    const handleDeleteEndpointSchema = (schemaId: number) => {
        deleteSchemaPayload(schemaId);
    };

    const handleAddWhitelist = (valToAdd?: string) => {
        const val = (valToAdd ?? inputVal).trim();

        if (!val) return;

        const normalized = val.startsWith('/') && val.length > 1 ? val.slice(1) : val;

        if (!endpoints.includes(normalized)) {
            setEndpoints([...endpoints, normalized]);
        }

        setInputVal('');
    };

    const handleRemoveWhitelist = (index: number) => {
        setEndpoints(endpoints.filter((_, i) => i !== index));
    };

    const handleSaveWhitelist = () => {
        setSavingWhitelist(true);
        const finalEndpoints = isRestricted && endpoints.length > 0 ? endpoints : null;

        router.patch(
            updateAllowedEndpoints(item.id).url,
            {
                allow_endpoints: finalEndpoints,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSavingWhitelist(false);
                    toast.success('Daftar Allowed Endpoints berhasil disimpan ke database!');
                },
                onError: (errs) => {
                    setSavingWhitelist(false);
                    const first = Object.values(errs)[0] as string;
                    toast.error(first || 'Gagal menyimpan allowed endpoints.');
                },
            },
        );
    };

    const registeredSchemas = item.schema_payloads ?? [];

    return (
        <>
            {/* Schema JSON Preview Sub-Dialog */}
            <EvaDialog open={previewSchema !== null} onOpenChange={(v) => !v && setPreviewSchema(null)}>
                <EvaDialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                    <EvaDialogHeader>
                        <div className="flex items-center gap-2">
                            <FileCodeIcon className="h-5 w-5 text-primary" />
                            <EvaDialogTitle className="text-base">
                                Response Schema: /{previewSchema?.sub_path} ({previewSchema?.http_method})
                            </EvaDialogTitle>
                        </div>
                        <EvaDialogDescription className="text-xs">
                            JSON Schema (Draft-07) tersimpan di tabel database <code className="font-mono">schema_payloads</code>.
                        </EvaDialogDescription>
                    </EvaDialogHeader>

                    {previewSchema && (
                        <div className="flex flex-col gap-4 py-2">
                            <div className="flex flex-col gap-1.5">
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        <LayersIcon className="h-3.5 w-3.5" />
                                        JSON Schema Definition
                                    </span>
                                    {previewSchema.response_schema && <CopyButton text={JSON.stringify(previewSchema.response_schema, null, 2)} label="Salin Schema" />}
                                </div>
                                <pre className="max-h-[260px] overflow-x-auto rounded-lg bg-zinc-950 p-3.5 font-mono text-xs leading-relaxed text-zinc-200 dark:bg-zinc-900">
                                    {previewSchema.response_schema ? JSON.stringify(previewSchema.response_schema, null, 2) : '// Belum ada response schema'}
                                </pre>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-between border-t pt-3">
                        <EvaButton variant="monolith" size="sm" asChild className="text-xs">
                            <Link href={itemSchemas(item.id).url}>
                                <ExternalLinkIcon className="mr-1.5 h-3.5 w-3.5" />
                                Buka di Halaman Kelola Schema
                            </Link>
                        </EvaButton>
                        <EvaButton variant="primary" size="sm" onClick={() => setPreviewSchema(null)}>
                            Tutup
                        </EvaButton>
                    </div>
                </EvaDialogContent>
            </EvaDialog>

            {/* Main Allowed Endpoints & Schema Modal */}
            <EvaDialog open={open} onOpenChange={(v) => !v && onClose()}>
                <EvaDialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
                    <EvaDialogHeader>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
                                    <ShieldCheckIcon className="h-5 w-5" />
                                </div>
                                <div>
                                    <EvaDialogTitle className="text-base">Allowed Endpoints &amp; Response Schema Database</EvaDialogTitle>
                                    <EvaDialogDescription className="text-xs">
                                        Kelola endpoint yang terdaftar, response schema JSON, dan izin akses gateway <code className="font-mono font-semibold text-primary">/{item.short_url}</code>
                                    </EvaDialogDescription>
                                </div>
                            </div>
                        </div>
                    </EvaDialogHeader>

                    {/* Tab Navigation */}
                    <div className="mt-1 flex border-b border-border text-xs">
                        <button
                            type="button"
                            onClick={() => setActiveTab('list')}
                            className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 font-medium transition-colors ${
                                activeTab === 'list' ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <LayersIcon className="h-3.5 w-3.5" />
                            1. Daftar Endpoint Schema ({registeredSchemas.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('add')}
                            className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 font-medium transition-colors ${
                                activeTab === 'add' ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <PlusIcon className="h-3.5 w-3.5" />
                            2. Tambah Endpoint &amp; Schema
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('whitelist')}
                            className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 font-medium transition-colors ${
                                activeTab === 'whitelist' ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <ShieldCheckIcon className="h-3.5 w-3.5" />
                            3. Whitelist Sub-Paths ({endpoints.length})
                        </button>
                    </div>

                    {/* TAB 1: LIST REGISTERED ENDPOINT SCHEMAS IN DATABASE */}
                    {activeTab === 'list' && (
                        <div className="flex flex-col gap-3 py-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">
                                    Tersimpan di tabel database <code className="font-mono font-semibold text-foreground">schema_payloads</code>
                                </span>
                                <EvaButton type="button" variant="monolith" size="sm" className="h-7 text-xs" onClick={() => setActiveTab('add')}>
                                    <PlusIcon className="mr-1 h-3.5 w-3.5" />
                                    Tambah Baru
                                </EvaButton>
                            </div>

                            {registeredSchemas.length === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-muted/20 p-6 text-center">
                                    <FileCodeIcon className="h-8 w-8 text-muted-foreground/50" />
                                    <p className="text-sm font-semibold">Belum Ada Endpoint Schema di Database</p>
                                    <p className="max-w-sm text-xs text-muted-foreground">Tambahkan endpoint beserta definisi response schema JSON untuk gateway ini.</p>
                                    <EvaButton type="button" variant="primary" size="sm" className="mt-2 text-xs" onClick={() => setActiveTab('add')}>
                                        <PlusIcon className="mr-1 h-3.5 w-3.5" />
                                        Buat Endpoint Schema Pertama
                                    </EvaButton>
                                </div>
                            ) : (
                                <div className="flex max-h-[340px] flex-col gap-2 overflow-y-auto pr-1">
                                    {registeredSchemas.map((ep) => (
                                        <div key={ep.id} className="flex items-center justify-between gap-3 rounded-lg border bg-card p-3 shadow-xs transition-all hover:bg-muted/20">
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                <EvaBadge variant="monolith" className="font-mono text-[11px] font-bold">
                                                    {ep.http_method}
                                                </EvaBadge>
                                                <div className="flex min-w-0 flex-col">
                                                    <span className="truncate font-mono text-xs font-semibold text-foreground">/{ep.sub_path || '(root)'}</span>
                                                    {ep.label && <span className="truncate text-[11px] text-muted-foreground">{ep.label}</span>}
                                                </div>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-2">
                                                {ep.response_schema ? (
                                                    <EvaButton type="button" variant="nominal" size="sm" className="h-7 text-xs" onClick={() => setPreviewSchema(ep)}>
                                                        <FileCodeIcon className="mr-1 h-3 w-3" />
                                                        Preview Schema
                                                    </EvaButton>
                                                ) : (
                                                    <EvaBadge variant="monolith" className="text-[10px]">
                                                        No Schema
                                                    </EvaBadge>
                                                )}

                                                <EvaButton
                                                    type="button"
                                                    variant="emergency"
                                                    size="sm"
                                                    className="h-7 w-7 p-0"
                                                    title="Hapus endpoint schema dari database"
                                                    onClick={() => handleDeleteEndpointSchema(ep.id)}
                                                >
                                                    <TrashIcon className="h-3.5 w-3.5" />
                                                </EvaButton>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 2: ADD NEW ENDPOINT WITH RESPONSE SCHEMA */}
                    {activeTab === 'add' && (
                        <div className="flex flex-col gap-4 py-2">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs">HTTP Method</Label>
                                    <EvaSelect value={newMethod} onValueChange={setNewMethod}>
                                        <EvaSelectTrigger className="h-9 text-xs">
                                            <EvaSelectValue />
                                        </EvaSelectTrigger>
                                        <EvaSelectContent>
                                            <EvaSelectItem value="GET">GET</EvaSelectItem>
                                            <EvaSelectItem value="POST">POST</EvaSelectItem>
                                            <EvaSelectItem value="PUT">PUT</EvaSelectItem>
                                            <EvaSelectItem value="PATCH">PATCH</EvaSelectItem>
                                            <EvaSelectItem value="DELETE">DELETE</EvaSelectItem>
                                        </EvaSelectContent>
                                    </EvaSelect>
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs">Sub-Path Endpoint</Label>
                                    <EvaInput
                                        value={newSubPath}
                                        onChange={(e) => setNewSubPath(e.target.value)}
                                        placeholder="contoh: master-program-studi atau users"
                                        className="h-9 font-mono text-xs"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label className="text-xs">Label / Deskripsi Endpoint</Label>
                                <EvaInput value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Contoh: Endpoint Data Program Studi Kampus" className="h-9 text-xs" />
                            </div>

                            {/* Response Schema JSON Editor */}
                            <div className="flex flex-col gap-1.5">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs font-semibold">Response Schema (JSON Schema Draft-07)</Label>
                                    <div className="flex items-center gap-1.5">
                                        <EvaButton
                                            type="button"
                                            variant="monolith"
                                            size="sm"
                                            className="h-6 px-2 text-[11px]"
                                            onClick={() => {
                                                const sample = prompt('Tempel contoh JSON respon untuk diinferensikan menjadi JSON Schema:');

                                                if (sample) handleAutoInferFromSample(sample);
                                            }}
                                        >
                                            <SparklesIcon className="mr-1 h-3 w-3 text-primary" />
                                            Infer dari Sample JSON
                                        </EvaButton>
                                    </div>
                                </div>
                                <textarea
                                    value={schemaInput}
                                    onChange={(e) => setSchemaInput(e.target.value)}
                                    rows={6}
                                    placeholder='{\n  "type": "object",\n  "properties": {\n    "status": { "type": "string" },\n    "data": { "type": "array" }\n  }\n}'
                                    className="w-full rounded-lg border bg-zinc-950 p-3 font-mono text-xs leading-relaxed text-zinc-200 focus:ring-1 focus:ring-primary focus:outline-none dark:bg-zinc-900"
                                />
                            </div>

                            <div className="flex items-center justify-end border-t pt-3">
                                <EvaButton type="button" variant="primary" size="sm" onClick={handleSaveNewEndpoint} disabled={savingSchema}>
                                    {savingSchema ? (
                                        <>
                                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                            Menyimpan...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2Icon className="mr-1.5 h-3.5 w-3.5" />
                                            Simpan Endpoint &amp; Schema ke Database
                                        </>
                                    )}
                                </EvaButton>
                            </div>
                        </div>
                    )}

                    {/* TAB 3: WHITELIST CONFIGURATION */}
                    {activeTab === 'whitelist' && (
                        <div className="flex flex-col gap-4 py-2">
                            {/* Mode Selection */}
                            <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3">
                                <span className="text-xs font-semibold tracking-wider text-foreground uppercase">Mode Keamanan Endpoint Gateway</span>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsRestricted(false)}
                                        className={`flex flex-col gap-1 rounded-md border p-2.5 text-left text-xs transition-all ${
                                            !isRestricted ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary' : 'border-border bg-background text-muted-foreground hover:bg-muted/50'
                                        }`}
                                    >
                                        <span className="flex items-center gap-1.5 font-semibold text-primary">
                                            <GlobeIcon className="h-3.5 w-3.5" />
                                            Semua Endpoint (ALL)
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">Klien bebas memanggil root &amp; sembarang sub-path backend.</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setIsRestricted(true)}
                                        className={`flex flex-col gap-1 rounded-md border p-2.5 text-left text-xs transition-all ${
                                            isRestricted
                                                ? 'border-emerald-500 bg-emerald-500/10 text-foreground ring-1 ring-emerald-500'
                                                : 'border-border bg-background text-muted-foreground hover:bg-muted/50'
                                        }`}
                                    >
                                        <span className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                                            <ShieldCheckIcon className="h-3.5 w-3.5" />
                                            Whitelist Tertentu
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">Hanya sub-path yang terdaftar yang diizinkan untuk dipanggil.</span>
                                    </button>
                                </div>
                            </div>

                            {isRestricted && (
                                <div className="flex flex-col gap-3">
                                    {/* Input Form */}
                                    <div className="flex flex-col gap-1.5">
                                        <Label className="text-xs font-semibold">Tambah Sub-Path ke Whitelist</Label>
                                        <div className="flex gap-2">
                                            <div className="relative flex-1">
                                                <span className="absolute top-1/2 left-3 -translate-y-1/2 font-mono text-xs text-muted-foreground">/</span>
                                                <EvaInput
                                                    value={inputVal}
                                                    onChange={(e) => setInputVal(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            handleAddWhitelist();
                                                        }
                                                    }}
                                                    placeholder="contoh: master-program-studi, mahasiswa/*, users"
                                                    className="h-9 pl-6 font-mono text-xs"
                                                />
                                            </div>
                                            <EvaButton type="button" variant="primary" size="sm" onClick={() => handleAddWhitelist()} className="h-9 px-3">
                                                <PlusIcon className="mr-1 h-3.5 w-3.5" />
                                                Tambah
                                            </EvaButton>
                                        </div>
                                    </div>

                                    {/* Quick Suggestions from registered schema_payloads */}
                                    {registeredSchemas.length > 0 && (
                                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                            <span className="text-[11px] text-muted-foreground">Dari Database Schema:</span>
                                            {registeredSchemas.map((s) => (
                                                <button
                                                    key={s.id}
                                                    type="button"
                                                    onClick={() => handleAddWhitelist(s.sub_path)}
                                                    className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
                                                >
                                                    +/{s.sub_path || '(root)'}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {/* List of Allowed Endpoints */}
                                    <div className="flex flex-col gap-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">Daftar Whitelist ({endpoints.length})</span>
                                            {endpoints.length > 0 && (
                                                <button type="button" onClick={() => setEndpoints([])} className="text-[11px] text-destructive hover:underline">
                                                    Hapus Semua
                                                </button>
                                            )}
                                        </div>

                                        {endpoints.length === 0 ? (
                                            <div className="rounded-lg border border-dashed bg-muted/20 p-4 text-center text-xs text-muted-foreground">
                                                Belum ada endpoint yang dimasukkan ke whitelist.
                                            </div>
                                        ) : (
                                            <div className="flex max-h-[160px] flex-wrap gap-2 overflow-y-auto rounded-lg border bg-background p-3">
                                                {endpoints.map((ep, idx) => (
                                                    <EvaBadge key={idx} variant="mint" className="flex items-center gap-1.5 py-1 pr-1 pl-2.5 font-mono text-xs">
                                                        <span>/{ep}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveWhitelist(idx)}
                                                            className="rounded-full p-0.5 text-muted-foreground hover:bg-emerald-500/20 hover:text-foreground"
                                                            title="Hapus endpoint ini"
                                                        >
                                                            <XIcon className="h-3 w-3" />
                                                        </button>
                                                    </EvaBadge>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center justify-end border-t pt-3">
                                <EvaButton type="button" variant="nominal" size="sm" onClick={handleSaveWhitelist} disabled={savingWhitelist}>
                                    {savingWhitelist ? (
                                        <>
                                            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                            Menyimpan...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2Icon className="mr-1.5 h-3.5 w-3.5" />
                                            Simpan Whitelist ke Database
                                        </>
                                    )}
                                </EvaButton>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-between border-t pt-3">
                        <EvaButton variant="monolith" size="sm" asChild className="text-xs">
                            <Link href={itemSchemas(item.id).url}>
                                <ExternalLinkIcon className="mr-1.5 h-3.5 w-3.5" />
                                Buka Halaman Penuh Schema
                            </Link>
                        </EvaButton>
                        <EvaButton variant="monolith" size="sm" onClick={onClose}>
                            Tutup
                        </EvaButton>
                    </div>
                </EvaDialogContent>
            </EvaDialog>
        </>
    );
}
export default AllowedEndpointsModal;
