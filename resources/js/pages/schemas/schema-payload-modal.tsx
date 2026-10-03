import { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { store as storeSchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { CopyButton } from '@/components/copy-button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { inferJsonSchema, generateFakeDataFromSchema } from '@/lib/json-schema';
import { toast } from 'sonner';
import {
    SparklesIcon,
    FileCodeIcon,
    LayersIcon,
    Settings2Icon,
    DicesIcon,
    RefreshCwIcon,
    CheckCircle2Icon,
} from 'lucide-react';
import type { ItemShort, SchemaPayload } from '@/types';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface SchemaPayloadModalProps {
    open: boolean;
    onOpenChange?: (open: boolean) => void;
    onClose?: () => void;
    itemShort: ItemShort;
    editingSchema: SchemaPayload | null;
    onSuccess?: () => void;
}

const DEFAULT_SAMPLE = {
    status: 'success',
    data: [
        {
            id: '664d3c5d-0049-463b-844c-54af2825bf7a',
            kode: '55201',
            nama_program_studi: 'Teknik Informatika',
            jenjang: 'S1',
            is_active: 1,
        },
    ],
};

export function SchemaPayloadModal({
    open,
    onOpenChange,
    onClose,
    itemShort,
    editingSchema,
    onSuccess,
}: SchemaPayloadModalProps) {
    const handleClose = (isOpen: boolean) => {
        onOpenChange?.(isOpen);
        if (!isOpen) {
            onClose?.();
        }
    };

    const [method, setMethod] = useState<HttpMethod>('GET');
    const [subPath, setSubPath] = useState('');
    const [schemaTab, setSchemaTab] = useState<'schema' | 'mock' | 'settings'>('schema');
    const [schemaJson, setSchemaJson] = useState('');
    const [mockJson, setMockJson] = useState('');
    const [mockStatusCode, setMockStatusCode] = useState(200);
    const [isMockEnabled, setIsMockEnabled] = useState(false);
    const [isValidated, setIsValidated] = useState(true);
    const [label, setLabel] = useState('');
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);
    const [fakeItemCount, setFakeItemCount] = useState(3);

    useEffect(() => {
        if (!open) return;

        if (editingSchema) {
            setMethod((editingSchema.http_method as HttpMethod) || 'GET');
            setSubPath(editingSchema.sub_path || '');
            setSchemaTab('schema');
            setSchemaJson(
                editingSchema.response_schema
                    ? JSON.stringify(editingSchema.response_schema, null, 2)
                    : '{\n  "type": "object"\n}'
            );
            setMockJson(
                editingSchema.mock_response
                    ? JSON.stringify(editingSchema.mock_response, null, 2)
                    : '{\n  "message": "Mock response"\n}'
            );
            setMockStatusCode(editingSchema.mock_status_code || 200);
            setIsMockEnabled(Boolean(editingSchema.is_mock_enabled));
            setIsValidated(Boolean(editingSchema.validated_at));
            setLabel(editingSchema.label || '');
            setNotes(editingSchema.notes || '');
        } else {
            setMethod('GET');
            setSubPath('');
            setSchemaTab('schema');
            const inferred = inferJsonSchema(DEFAULT_SAMPLE);
            setSchemaJson(JSON.stringify(inferred, null, 2));
            setMockJson(JSON.stringify(DEFAULT_SAMPLE, null, 2));
            setMockStatusCode(200);
            setIsMockEnabled(true);
            setIsValidated(true);
            setLabel('');
            setNotes('');
        }
    }, [open, editingSchema]);

    const handleGenerateFakeData = (count = fakeItemCount) => {
        let parsedSchema: Record<string, unknown> | null = null;
        try {
            parsedSchema = JSON.parse(schemaJson);
        } catch {
            toast.error('Format JSON Schema tidak valid. Silakan perbaiki sintaks schema terlebih dahulu.');
            return;
        }

        const fakeData = generateFakeDataFromSchema(parsedSchema, '', 0, count);
        const formatted = JSON.stringify(fakeData, null, 2);
        setMockJson(formatted);
        setSchemaTab('mock');
        toast.success(`Data tiruan (Faker) berhasil digenerate (${count} baris/elemen)!`);
    };

    const handleInferSchemaFromMock = () => {
        let parsedMock: unknown = null;
        try {
            parsedMock = JSON.parse(mockJson);
        } catch {
            toast.error('Format JSON Mock tidak valid.');
            return;
        }

        const inferred = inferJsonSchema(parsedMock);
        setSchemaJson(JSON.stringify(inferred, null, 2));
        toast.success('JSON Schema berhasil diekstrak ulang dari Mock Payload!');
    };

    const handleSave = () => {
        let parsedSchema: unknown = null;
        try {
            parsedSchema = JSON.parse(schemaJson);
        } catch {
            toast.error('Format JSON Schema tidak valid. Mohon periksa kembali.');
            return;
        }

        let parsedMock: unknown = null;
        try {
            parsedMock = JSON.parse(mockJson);
        } catch {
            parsedMock = mockJson;
        }

        setSaving(true);
        router.post(
            storeSchemaPayload().url,
            {
                id: editingSchema?.id,
                item_short_id: itemShort.id,
                sub_path: subPath.trim().replace(/^\/+/, ''),
                http_method: method,
                response_schema: parsedSchema as any,
                mock_response: parsedMock as any,
                mock_status_code: mockStatusCode,
                is_mock_enabled: isMockEnabled,
                is_validated: isValidated,
                label: label,
                notes: notes,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSaving(false);
                    handleClose(false);
                    toast.success('Schema & Mock Response berhasil disimpan!');
                    onSuccess?.();
                },
                onError: (errors) => {
                    setSaving(false);
                    toast.error('Gagal menyimpan schema', {
                        description: Object.values(errors).flat().join(', '),
                    });
                },
            }
        );
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="min-w-3xl max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                            <SparklesIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <DialogTitle className="text-lg">
                                {editingSchema
                                    ? 'Edit Schema Payload & Mock Response'
                                    : 'Buat Schema Payload & Mock Response'}
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                Konfigurasi JSON Schema, generate data tiruan (faker), dan kelola respons tiruan untuk gateway.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {/* Target Route Config Form */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 rounded-lg border bg-muted/30 text-xs">
                    <div className="sm:col-span-3 flex flex-col gap-1">
                        <Label htmlFor="modal-method-select" className="text-[11px] font-semibold text-muted-foreground uppercase">
                            HTTP Method
                        </Label>
                        <select
                            id="modal-method-select"
                            value={method}
                            onChange={(e) => setMethod(e.target.value as HttpMethod)}
                            className="border-input bg-background text-xs h-8 rounded-md border px-2 font-semibold shadow-xs focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                            <option value="GET">GET</option>
                            <option value="POST">POST</option>
                            <option value="PUT">PUT</option>
                            <option value="PATCH">PATCH</option>
                            <option value="DELETE">DELETE</option>
                        </select>
                    </div>

                    <div className="sm:col-span-9 flex flex-col gap-1">
                        <Label htmlFor="modal-subpath-input" className="text-[11px] font-semibold text-muted-foreground uppercase">
                            Sub Path Endpoint (opsional)
                        </Label>
                        <div className="flex items-center border rounded-md bg-background px-3 h-8 text-xs shadow-xs">
                            <span className="text-muted-foreground select-none font-mono text-xs">/{itemShort.short_url}/</span>
                            <input
                                id="modal-subpath-input"
                                type="text"
                                value={subPath}
                                onChange={(e) => setSubPath(e.target.value)}
                                placeholder="master-program-studi"
                                className="flex-1 bg-transparent font-mono text-xs text-foreground focus:outline-none px-1"
                            />
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b gap-4 text-sm mt-1">
                    <button
                        type="button"
                        onClick={() => setSchemaTab('schema')}
                        className={`pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors ${
                            schemaTab === 'schema'
                                ? 'border-primary text-primary font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <FileCodeIcon className="h-3.5 w-3.5" />
                        1. Inferred JSON Schema
                    </button>
                    <button
                        type="button"
                        onClick={() => setSchemaTab('mock')}
                        className={`pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors ${
                            schemaTab === 'mock'
                                ? 'border-primary text-primary font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <LayersIcon className="h-3.5 w-3.5" />
                        2. Mock Response &amp; Faker Generator
                    </button>
                    <button
                        type="button"
                        onClick={() => setSchemaTab('settings')}
                        className={`pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors ${
                            schemaTab === 'settings'
                                ? 'border-primary text-primary font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Settings2Icon className="h-3.5 w-3.5" />
                        3. Validasi &amp; Pengaturan
                    </button>
                </div>

                {/* Tab 1: JSON Schema */}
                {schemaTab === 'schema' && (
                    <div className="flex flex-col gap-2 pt-2">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <Label htmlFor="modal-schema-json" className="text-xs text-muted-foreground">
                                Format JSON Schema (Draft-07):
                            </Label>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-6 text-xs gap-1"
                                    onClick={handleInferSchemaFromMock}
                                    title="Ekstrak skema dari konten Mock Response"
                                >
                                    <SparklesIcon className="h-3 w-3 text-primary" />
                                    Ekstrak dari Mock
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 text-xs"
                                    onClick={() => {
                                        try {
                                            setSchemaJson(JSON.stringify(JSON.parse(schemaJson), null, 2));
                                        } catch {
                                            toast.error('JSON Schema tidak valid');
                                        }
                                    }}
                                >
                                    Format JSON
                                </Button>
                                <CopyButton text={schemaJson} label="Salin Schema" />
                            </div>
                        </div>
                        <textarea
                            id="modal-schema-json"
                            rows={11}
                            value={schemaJson}
                            onChange={(e) => setSchemaJson(e.target.value)}
                            className="font-mono text-xs bg-zinc-950 text-zinc-200 dark:bg-zinc-900 border rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed"
                            placeholder="{}"
                        />
                        <div className="flex items-center justify-between pt-1">
                            <p className="text-[11px] text-muted-foreground">
                                Mendefinisikan bentuk, field, dan tipe data dari payload respons API.
                            </p>
                            <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                className="h-7 text-xs gap-1.5"
                                onClick={() => handleGenerateFakeData(fakeItemCount)}
                            >
                                <DicesIcon className="h-3.5 w-3.5 text-primary" />
                                Generate Fake Data dari Schema Ini &rarr;
                            </Button>
                        </div>
                    </div>
                )}

                {/* Tab 2: Mock & Faker Generator */}
                {schemaTab === 'mock' && (
                    <div className="flex flex-col gap-2.5 pt-2">
                        {/* Faker Generator Action Toolbar */}
                        <div className="rounded-lg border bg-primary/5 p-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <div className="p-1 rounded-md bg-primary/10 text-primary">
                                    <DicesIcon className="h-4 w-4" />
                                </div>
                                <div>
                                    <span className="text-xs font-bold text-foreground">Generator Data Tiruan (Faker)</span>
                                    <p className="text-[11px] text-muted-foreground">
                                        Otomatis isi mock dengan data sintetis realistis berdasarkan JSON Schema
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <select
                                    value={fakeItemCount}
                                    onChange={(e) => setFakeItemCount(parseInt(e.target.value) || 3)}
                                    className="border-input bg-background text-xs h-7 rounded-md border px-2 font-medium shadow-xs"
                                    title="Jumlah elemen array generator"
                                >
                                    <option value={1}>1 Item</option>
                                    <option value={3}>3 Items</option>
                                    <option value={5}>5 Items</option>
                                    <option value={10}>10 Items</option>
                                </select>

                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => handleGenerateFakeData(fakeItemCount)}
                                    className="h-7 text-xs bg-primary hover:bg-primary/90 text-primary-foreground gap-1"
                                >
                                    <SparklesIcon className="h-3.5 w-3.5" />
                                    Generate Fake Data
                                </Button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                            <Label htmlFor="modal-mock-json" className="text-xs text-muted-foreground">
                                Payload Respons Tiruan (Mock JSON Data):
                            </Label>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 text-xs"
                                    onClick={() => {
                                        try {
                                            setMockJson(JSON.stringify(JSON.parse(mockJson), null, 2));
                                        } catch {
                                            toast.error('JSON Mock tidak valid');
                                        }
                                    }}
                                >
                                    Format JSON
                                </Button>
                                <CopyButton text={mockJson} label="Salin Mock" />
                            </div>
                        </div>

                        <textarea
                            id="modal-mock-json"
                            rows={11}
                            value={mockJson}
                            onChange={(e) => setMockJson(e.target.value)}
                            className="font-mono text-xs bg-zinc-950 text-zinc-200 dark:bg-zinc-900 border rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed"
                            placeholder="{}"
                        />
                    </div>
                )}

                {/* Tab 3: Settings */}
                {schemaTab === 'settings' && (
                    <div className="flex flex-col gap-4 pt-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="modal-status-code" className="text-xs">
                                    Mock HTTP Status Code
                                </Label>
                                <Input
                                    id="modal-status-code"
                                    type="number"
                                    value={mockStatusCode}
                                    onChange={(e) => setMockStatusCode(parseInt(e.target.value) || 200)}
                                    className="font-mono text-xs"
                                    min={100}
                                    max={599}
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="modal-schema-title" className="text-xs">
                                    Label / Nama Endpoint
                                </Label>
                                <Input
                                    id="modal-schema-title"
                                    type="text"
                                    value={label}
                                    onChange={(e) => setLabel(e.target.value)}
                                    placeholder="Contoh: Master Program Studi"
                                    className="text-xs"
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="modal-schema-desc" className="text-xs">
                                Catatan / Dokumentasi Endpoint (Opsional)
                            </Label>
                            <textarea
                                id="modal-schema-desc"
                                rows={3}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="text-xs bg-background border rounded-md p-2.5 focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="Catatan tambahan mengenai struktur data atau kondisi skema ini..."
                            />
                        </div>

                        {/* Toggles */}
                        <div className="rounded-lg border p-4 bg-muted/20 flex flex-col gap-4">
                            <div className="flex items-start gap-3">
                                <Checkbox
                                    id="modal-toggle-mock"
                                    checked={isMockEnabled}
                                    onCheckedChange={(checked) => setIsMockEnabled(Boolean(checked))}
                                    className="mt-0.5"
                                />
                                <div className="flex flex-col">
                                    <Label htmlFor="modal-toggle-mock" className="text-xs font-semibold cursor-pointer">
                                        Aktifkan Mock Response Gateway Langsung
                                    </Label>
                                    <span className="text-[11px] text-muted-foreground">
                                        Ketika aktif, request client ke <code className="font-mono text-primary">/{itemShort.short_url}{subPath ? `/${subPath.replace(/^\/+/, '')}` : ''}</code> akan langsung merespons dengan data mock di atas tanpa mem-proxy ke server backend asli.
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-start gap-3 border-t pt-3">
                                <Checkbox
                                    id="modal-toggle-validate"
                                    checked={isValidated}
                                    onCheckedChange={(checked) => setIsValidated(Boolean(checked))}
                                    className="mt-0.5"
                                />
                                <div className="flex flex-col">
                                    <Label htmlFor="modal-toggle-validate" className="text-xs font-semibold cursor-pointer">
                                        Validasi &amp; Setujui Skema Ini
                                    </Label>
                                    <span className="text-[11px] text-muted-foreground">
                                        Menandai skema ini sebagai tervalidasi resmi oleh akun admin Anda saat ini.
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <DialogFooter className="border-t pt-3 flex items-center justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleClose(false)}
                        disabled={saving}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        onClick={handleSave}
                        disabled={saving}
                        className="bg-primary text-primary-foreground"
                    >
                        {saving ? (
                            <>
                                <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                Menyimpan...
                            </>
                        ) : (
                            <>
                                <CheckCircle2Icon className="mr-1.5 h-3.5 w-3.5" />
                                Simpan Schema Payload
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default SchemaPayloadModal;
