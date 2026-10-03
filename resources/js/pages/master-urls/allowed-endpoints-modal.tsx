import React, { useState, useEffect } from 'react';
import { Link, router } from '@inertiajs/react';
import type { ItemShort, SchemaPayload } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { CopyButton } from '@/components/copy-button';
import { toast } from 'sonner';
import { inferJsonSchema, generateFakeDataFromSchema } from '@/lib/json-schema';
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
        ShieldCheckIcon,
        LayersIcon,
        PlusIcon,
        FileCodeIcon,
        SparklesIcon,
        TrashIcon,
        DicesIcon,
        RefreshCwIcon,
        CheckCircle2Icon,
        GlobeIcon,
        XIcon,
        ExternalLinkIcon,
    } from 'lucide-react';
import { store as storeSchemaPayload, destroy as destroySchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { updateAllowedEndpoints, schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';

interface AllowedEndpointsModalProps {
    item: ItemShort | null;
    open: boolean;
    onClose: () => void;
}

export function AllowedEndpointsModal({
    item,
    open,
    onClose,
}: AllowedEndpointsModalProps) {
    if (!item) return null;

    const [activeTab, setActiveTab] = useState<'list' | 'add' | 'whitelist'>('list');
    const [previewSchema, setPreviewSchema] = useState<SchemaPayload | null>(null);

    // Add endpoint form states
    const [newSubPath, setNewSubPath] = useState('');
    const [newMethod, setNewMethod] = useState('GET');
    const [newLabel, setNewLabel] = useState('');
    const [schemaInput, setSchemaInput] = useState('');
    const [mockInput, setMockInput] = useState('');
    const [isMockEnabled, setIsMockEnabled] = useState(false);
    const [isValidated, setIsValidated] = useState(true);
    const [savingSchema, setSavingSchema] = useState(false);
    const [fakeItemCount, setFakeItemCount] = useState(3);

    // Whitelist states
    const [isRestricted, setIsRestricted] = useState<boolean>(
        Boolean(item.allow_endpoints && item.allow_endpoints.length > 0)
    );
    const [endpoints, setEndpoints] = useState<string[]>(
        item.allow_endpoints ?? []
    );
    const [inputVal, setInputVal] = useState('');
    const [savingWhitelist, setSavingWhitelist] = useState(false);

    // Sync when item changes
    useEffect(() => {
        setIsRestricted(Boolean(item.allow_endpoints && item.allow_endpoints.length > 0));
        setEndpoints(item.allow_endpoints ?? []);
        setInputVal('');
        setActiveTab('list');
        setPreviewSchema(null);
        resetNewForm();
    }, [item]);

    const resetNewForm = () => {
        setNewSubPath('');
        setNewMethod('GET');
        setNewLabel('');
        setSchemaInput('');
        setMockInput('');
        setIsMockEnabled(false);
        setIsValidated(true);
        setFakeItemCount(3);
    };

    const handleAutoInferFromSample = (sampleJsonStr: string) => {
        try {
            const parsed = JSON.parse(sampleJsonStr);
            const schema = inferJsonSchema(parsed);
            const schemaStr = JSON.stringify(schema, null, 2);
            setSchemaInput(schemaStr);

            const mock = generateFakeDataFromSchema(schema, undefined, undefined, 3);
            setMockInput(JSON.stringify(mock, null, 2));
            toast.success('JSON Schema & Fake Mock data berhasil digenerate!');
        } catch {
            toast.error('Sample JSON tidak valid.');
        }
    };

    const handleGenerateFakeData = (count = fakeItemCount) => {
        try {
            if (!schemaInput.trim()) {
                toast.error('Silakan masukkan atau generate JSON Schema terlebih dahulu.');
                return;
            }
            const schema = JSON.parse(schemaInput);
            const fakeData = generateFakeDataFromSchema(schema, undefined, undefined, count);
            setMockInput(JSON.stringify(fakeData, null, 2));
            setFakeItemCount(count);
            toast.success(`Berhasil generate ${count} mock data fake!`);
        } catch {
            toast.error('JSON Schema tidak valid. Periksa format JSON Schema.');
        }
    };

    const handleSaveNewEndpoint = () => {
        let parsedSchema: Record<string, unknown> | null = null;
        let parsedMock: unknown = null;

        try {
            if (schemaInput.trim()) {
                parsedSchema = JSON.parse(schemaInput);
            }
        } catch {
            toast.error('JSON Schema tidak valid. Mohon periksa sintaks JSON.');
            return;
        }

        try {
            if (mockInput.trim()) {
                parsedMock = JSON.parse(mockInput);
            }
        } catch {
            toast.error('Mock Response JSON tidak valid. Mohon periksa sintaks JSON.');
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
                mock_response: parsedMock,
                mock_status_code: 200,
                is_mock_enabled: isMockEnabled,
                is_validated: isValidated,
                label: newLabel || null,
            },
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
            }
        );
    };

    const handleDeleteEndpointSchema = (schemaId: number) => {
        if (confirm('Yakin ingin menghapus Endpoint & Response Schema ini dari database?')) {
            router.delete(destroySchemaPayload(schemaId).url, {
                preserveScroll: true,
                onSuccess: () => toast.success('Endpoint & Response Schema berhasil dihapus.'),
            });
        }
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
            }
        );
    };

    const registeredSchemas = item.schema_payloads ?? [];

    return (
        <>
            {/* Schema JSON Preview Sub-Dialog */}
            <Dialog open={previewSchema !== null} onOpenChange={(v) => !v && setPreviewSchema(null)}>
                <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-center gap-2">
                            <FileCodeIcon className="text-primary h-5 w-5" />
                            <DialogTitle className="text-base">
                                Response Schema: /{previewSchema?.sub_path} ({previewSchema?.http_method})
                            </DialogTitle>
                        </div>
                        <DialogDescription className="text-xs">
                            JSON Schema (Draft-07) dan data mock tersimpan di tabel database <code className="font-mono">schema_payloads</code>.
                        </DialogDescription>
                    </DialogHeader>

                    {previewSchema && (
                        <div className="flex flex-col gap-4 py-2">
                            {/* Response Schema */}
                            <div className="flex flex-col gap-1.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                        <LayersIcon className="h-3.5 w-3.5" />
                                        JSON Schema Definition
                                    </span>
                                    {previewSchema.response_schema && (
                                        <CopyButton text={JSON.stringify(previewSchema.response_schema, null, 2)} label="Salin Schema" />
                                    )}
                                </div>
                                <pre className="bg-zinc-950 text-zinc-200 dark:bg-zinc-900 overflow-x-auto rounded-lg p-3.5 font-mono text-xs max-h-[260px] leading-relaxed">
                                    {previewSchema.response_schema ? JSON.stringify(previewSchema.response_schema, null, 2) : '// Belum ada response schema'}
                                </pre>
                            </div>

                            {/* Mock Response */}
                            {previewSchema.mock_response && (
                                <div className="flex flex-col gap-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                            <SparklesIcon className="h-3.5 w-3.5 text-primary" />
                                            Mock Response JSON (Faker)
                                        </span>
                                        <CopyButton text={JSON.stringify(previewSchema.mock_response, null, 2)} label="Salin Mock JSON" />
                                    </div>
                                    <pre className="bg-zinc-950 text-zinc-200 dark:bg-zinc-900 overflow-x-auto rounded-lg p-3.5 font-mono text-xs max-h-[220px] leading-relaxed">
                                        {JSON.stringify(previewSchema.mock_response, null, 2)}
                                    </pre>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="flex items-center justify-between border-t pt-3">
                        <Button variant="outline" size="sm" asChild className="text-xs">
                            <Link href={itemSchemas(item.id).url}>
                                <ExternalLinkIcon className="mr-1.5 h-3.5 w-3.5" />
                                Buka di Halaman Kelola Schema &amp; Mocks
                            </Link>
                        </Button>
                        <Button variant="default" size="sm" onClick={() => setPreviewSchema(null)}>
                            Tutup
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Main Allowed Endpoints & Schema Modal */}
            <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
                <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                    <ShieldCheckIcon className="h-5 w-5" />
                                </div>
                                <div>
                                    <DialogTitle className="text-base">Allowed Endpoints &amp; Response Schema Database</DialogTitle>
                                    <DialogDescription className="text-xs">
                                        Kelola endpoint yang terdaftar, response schema JSON, dan izin akses gateway <code className="font-mono text-primary font-semibold">/{item.short_url}</code>
                                    </DialogDescription>
                                </div>
                            </div>
                        </div>
                    </DialogHeader>

                    {/* Tab Navigation */}
                    <div className="flex border-b border-border text-xs mt-1">
                        <button
                            type="button"
                            onClick={() => setActiveTab('list')}
                            className={`px-4 py-2.5 font-medium border-b-2 transition-colors flex items-center gap-1.5 ${activeTab === 'list'
                                ? 'border-primary text-primary font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            <LayersIcon className="h-3.5 w-3.5" />
                            1. Daftar Endpoint Schema ({registeredSchemas.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('add')}
                            className={`px-4 py-2.5 font-medium border-b-2 transition-colors flex items-center gap-1.5 ${activeTab === 'add'
                                ? 'border-primary text-primary font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            <PlusIcon className="h-3.5 w-3.5" />
                            2. Tambah Endpoint &amp; Schema
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('whitelist')}
                            className={`px-4 py-2.5 font-medium border-b-2 transition-colors flex items-center gap-1.5 ${activeTab === 'whitelist'
                                ? 'border-primary text-primary font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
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
                                    Tersimpan di tabel database <code className="font-mono text-foreground font-semibold">schema_payloads</code>
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-xs"
                                    onClick={() => setActiveTab('add')}
                                >
                                    <PlusIcon className="mr-1 h-3.5 w-3.5" />
                                    Tambah Baru
                                </Button>
                            </div>

                            {registeredSchemas.length === 0 ? (
                                <div className="p-6 rounded-xl border border-dashed text-center bg-muted/20 flex flex-col items-center justify-center gap-2">
                                    <FileCodeIcon className="h-8 w-8 text-muted-foreground/50" />
                                    <p className="text-sm font-semibold">Belum Ada Endpoint Schema di Database</p>
                                    <p className="text-xs text-muted-foreground max-w-sm">
                                        Tambahkan endpoint beserta definisi response schema JSON dan fake mock data untuk gateway ini.
                                    </p>
                                    <Button
                                        type="button"
                                        size="sm"
                                        className="mt-2 text-xs"
                                        onClick={() => setActiveTab('add')}
                                    >
                                        <PlusIcon className="mr-1 h-3.5 w-3.5" />
                                        Buat Endpoint Schema Pertama
                                    </Button>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1">
                                    {registeredSchemas.map((ep) => (
                                        <div
                                            key={ep.id}
                                            className="p-3 rounded-lg border bg-card hover:bg-muted/20 transition-all flex items-center justify-between gap-3 shadow-xs"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <Badge variant="outline" className="font-mono text-[11px] font-bold">
                                                    {ep.http_method}
                                                </Badge>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-mono text-xs font-semibold text-foreground truncate">
                                                        /{ep.sub_path || '(root)'}
                                                    </span>
                                                    {ep.label && (
                                                        <span className="text-[11px] text-muted-foreground truncate">{ep.label}</span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0">
                                                {ep.response_schema ? (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-7 text-xs border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                                                        onClick={() => setPreviewSchema(ep)}
                                                    >
                                                        <FileCodeIcon className="mr-1 h-3 w-3" />
                                                        Preview Schema
                                                    </Button>
                                                ) : (
                                                    <Badge variant="secondary" className="text-[10px]">No Schema</Badge>
                                                )}

                                                {ep.is_mock_enabled && (
                                                    <Badge className="bg-emerald-500/10 text-emerald-600 text-[10px] border-emerald-500/20">
                                                        Mock ON
                                                    </Badge>
                                                )}

                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                                    title="Hapus endpoint schema dari database"
                                                    onClick={() => handleDeleteEndpointSchema(ep.id)}
                                                >
                                                    <TrashIcon className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 2: ADD NEW ENDPOINT WITH RESPONSE SCHEMA & FAKER */}
                    {activeTab === 'add' && (
                        <div className="flex flex-col gap-4 py-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs">HTTP Method</Label>
                                    <select
                                        value={newMethod}
                                        onChange={(e) => setNewMethod(e.target.value)}
                                        className="h-9 px-3 rounded-md border bg-background text-xs font-mono"
                                    >
                                        <option value="GET">GET</option>
                                        <option value="POST">POST</option>
                                        <option value="PUT">PUT</option>
                                        <option value="PATCH">PATCH</option>
                                        <option value="DELETE">DELETE</option>
                                    </select>
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs">Sub-Path Endpoint</Label>
                                    <Input
                                        value={newSubPath}
                                        onChange={(e) => setNewSubPath(e.target.value)}
                                        placeholder="contoh: master-program-studi atau users"
                                        className="h-9 text-xs font-mono"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label className="text-xs">Label / Deskripsi Endpoint</Label>
                                <Input
                                    value={newLabel}
                                    onChange={(e) => setNewLabel(e.target.value)}
                                    placeholder="Contoh: Endpoint Data Program Studi Kampus"
                                    className="h-9 text-xs"
                                />
                            </div>

                            {/* Response Schema JSON Editor */}
                            <div className="flex flex-col gap-1.5">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs font-semibold">Response Schema (JSON Schema Draft-07)</Label>
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-6 text-[11px] px-2"
                                            onClick={() => {
                                                const sample = prompt('Tempel contoh JSON respon untuk diinferensikan menjadi JSON Schema:');
                                                if (sample) handleAutoInferFromSample(sample);
                                            }}
                                        >
                                            <SparklesIcon className="mr-1 h-3 w-3 text-primary" />
                                            Infer dari Sample JSON
                                        </Button>
                                    </div>
                                </div>
                                <textarea
                                    value={schemaInput}
                                    onChange={(e) => setSchemaInput(e.target.value)}
                                    rows={6}
                                    placeholder="{\n  &quot;type&quot;: &quot;object&quot;,\n  &quot;properties&quot;: {\n    &quot;status&quot;: { &quot;type&quot;: &quot;string&quot; },\n    &quot;data&quot;: { &quot;type&quot;: &quot;array&quot; }\n  }\n}"
                                    className="w-full font-mono text-xs p-3 rounded-lg border bg-zinc-950 text-zinc-200 dark:bg-zinc-900 leading-relaxed focus:outline-none focus:ring-1 focus:ring-primary"
                                />
                            </div>

                            {/* Faker Synthesizer */}
                            <div className="flex flex-col gap-2 p-3 rounded-lg border bg-primary/5 border-primary/20">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-foreground flex items-center gap-1.5">
                                        <DicesIcon className="h-4 w-4 text-primary" />
                                        Generate Fake Mock dari Schema:
                                    </span>
                                    <div className="flex items-center gap-1">
                                        {[1, 3, 5].map((c) => (
                                            <Button
                                                key={c}
                                                type="button"
                                                size="sm"
                                                variant={fakeItemCount === c ? 'default' : 'outline'}
                                                className="h-6 text-[11px] px-2"
                                                onClick={() => handleGenerateFakeData(c)}
                                            >
                                                {c} item
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                                <textarea
                                    value={mockInput}
                                    onChange={(e) => setMockInput(e.target.value)}
                                    rows={4}
                                    placeholder="// Mock response JSON hasil sintesis Faker"
                                    className="w-full font-mono text-xs p-2.5 rounded-md border bg-zinc-950 text-zinc-200 dark:bg-zinc-900 leading-relaxed"
                                />
                            </div>

                            <div className="flex items-center justify-between border-t pt-3">
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="new-is-mock-enabled"
                                        checked={isMockEnabled}
                                        onCheckedChange={(c) => setIsMockEnabled(Boolean(c))}
                                    />
                                    <label htmlFor="new-is-mock-enabled" className="text-xs font-medium cursor-pointer">
                                        Aktifkan Mock Gateway
                                    </label>
                                </div>

                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleSaveNewEndpoint}
                                    disabled={savingSchema}
                                    className="bg-primary hover:bg-primary/90"
                                >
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
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* TAB 3: WHITELIST CONFIGURATION */}
                    {activeTab === 'whitelist' && (
                        <div className="flex flex-col gap-4 py-2">
                            {/* Mode Selection */}
                            <div className="flex flex-col gap-2 p-3 rounded-lg border bg-muted/40">
                                <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
                                    Mode Keamanan Endpoint Gateway
                                </span>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsRestricted(false)}
                                        className={`p-2.5 rounded-md border text-left text-xs transition-all flex flex-col gap-1 ${!isRestricted
                                            ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary'
                                            : 'border-border bg-background text-muted-foreground hover:bg-muted/50'
                                            }`}
                                    >
                                        <span className="font-semibold text-primary flex items-center gap-1.5">
                                            <GlobeIcon className="h-3.5 w-3.5" />
                                            Semua Endpoint (ALL)
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">
                                            Klien bebas memanggil root &amp; sembarang sub-path backend.
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setIsRestricted(true)}
                                        className={`p-2.5 rounded-md border text-left text-xs transition-all flex flex-col gap-1 ${isRestricted
                                            ? 'border-emerald-500 bg-emerald-500/10 text-foreground ring-1 ring-emerald-500'
                                            : 'border-border bg-background text-muted-foreground hover:bg-muted/50'
                                            }`}
                                    >
                                        <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                                            <ShieldCheckIcon className="h-3.5 w-3.5" />
                                            Whitelist Tertentu
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">
                                            Hanya sub-path yang terdaftar yang diizinkan untuk dipanggil.
                                        </span>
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
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-muted-foreground text-xs">/</span>
                                                <Input
                                                    value={inputVal}
                                                    onChange={(e) => setInputVal(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            handleAddWhitelist();
                                                        }
                                                    }}
                                                    placeholder="contoh: master-program-studi, mahasiswa/*, users"
                                                    className="pl-6 h-9 font-mono text-xs"
                                                />
                                            </div>
                                            <Button type="button" size="sm" onClick={() => handleAddWhitelist()} className="h-9 px-3">
                                                <PlusIcon className="mr-1 h-3.5 w-3.5" />
                                                Tambah
                                            </Button>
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
                                                    className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                                                >
                                                    +/{s.sub_path || '(root)'}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {/* List of Allowed Endpoints */}
                                    <div className="flex flex-col gap-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-muted-foreground uppercase text-[10px] tracking-wider">
                                                Daftar Whitelist ({endpoints.length})
                                            </span>
                                            {endpoints.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setEndpoints([])}
                                                    className="text-[11px] text-destructive hover:underline"
                                                >
                                                    Hapus Semua
                                                </button>
                                            )}
                                        </div>

                                        {endpoints.length === 0 ? (
                                            <div className="p-4 rounded-lg border border-dashed text-center text-xs text-muted-foreground bg-muted/20">
                                                Belum ada endpoint yang dimasukkan ke whitelist.
                                            </div>
                                        ) : (
                                            <div className="flex flex-wrap gap-2 p-3 rounded-lg border bg-background max-h-[160px] overflow-y-auto">
                                                {endpoints.map((ep, idx) => (
                                                    <Badge
                                                        key={idx}
                                                        variant="secondary"
                                                        className="font-mono text-xs pl-2.5 pr-1 py-1 flex items-center gap-1.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                                                    >
                                                        <span>/{ep}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveWhitelist(idx)}
                                                            className="hover:bg-emerald-500/20 rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                                                            title="Hapus endpoint ini"
                                                        >
                                                            <XIcon className="h-3 w-3" />
                                                        </button>
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center justify-end border-t pt-3">
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleSaveWhitelist}
                                    disabled={savingWhitelist}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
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
                                </Button>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-between border-t pt-3">
                        <Button variant="ghost" size="sm" asChild className="text-xs">
                            <Link href={itemSchemas(item.id).url}>
                                <ExternalLinkIcon className="mr-1.5 h-3.5 w-3.5" />
                                Buka Halaman Penuh Schema &amp; Mocks
                            </Link>
                        </Button>
                        <Button variant="outline" size="sm" onClick={onClose}>
                            Tutup
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
export default AllowedEndpointsModal;
