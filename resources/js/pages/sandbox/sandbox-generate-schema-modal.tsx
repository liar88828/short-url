import { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import { store as storeSchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
import { inferJsonSchema } from '@/lib/json-schema';
import { FakerFormTab } from '@/pages/item-shorts/faker-form-tab';
import { toast } from 'sonner';
import {
    SparklesIcon,
    FileCodeIcon,
    LayersIcon,
    Settings2Icon,
    CheckCircle2Icon,
    RefreshCwIcon,
    Wand2Icon,
    DicesIcon,
} from 'lucide-react';
import type { ItemShort, SchemaPayload } from '@/types';

export interface SandboxGenerateSchemaModalProps {
    open: boolean;
    onOpenChange?: (open: boolean) => void;
    onClose?: () => void;
    selectedItem?: ItemShort;
    itemShort?: ItemShort;
    editingSchema?: SchemaPayload | null;
    method?: string;
    shortCode?: string;
    cleanSubPath?: string;
    responseBody?: string;
    responseStatus?: number;
    onSuccess?: () => void;
}

function getMethodColor(m: string): string {
    switch (m.toUpperCase()) {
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
        default:
            return 'bg-muted text-muted-foreground';
    }
}

export function SandboxGenerateSchemaModal({
    open,
    onOpenChange,
    onClose,
    selectedItem,
    itemShort,
    editingSchema: initialEditingSchema,
    method = 'GET',
    shortCode = '',
    cleanSubPath = '',
    responseBody = '',
    responseStatus = 200,
    onSuccess,
}: SandboxGenerateSchemaModalProps) {
    const handleClose = (isOpen: boolean) => {
        onOpenChange?.(isOpen);
        if (!isOpen) {
            onClose?.();
        }
    };

    const activeItem = selectedItem || itemShort;

    const shouldFetch = Boolean(open && initialEditingSchema?.id);
    const { data: schemaData, isValidating } = useSWR<{ schema: SchemaPayload }>(
        shouldFetch ? `/schemas?id=${initialEditingSchema?.id}` : null,
        fetcher,
        {
            fallbackData: initialEditingSchema ? { schema: initialEditingSchema } : undefined,
            revalidateOnFocus: false,
        }
    );

    const editingSchema = schemaData?.schema ?? initialEditingSchema;

    const [schemaTab, setSchemaTab] = useState<'schema' | 'faker-form' | 'mock' | 'settings'>('schema');
    const [currentMethod, setCurrentMethod] = useState(method);
    const [currentSubPath, setCurrentSubPath] = useState(cleanSubPath);
    const [generatedSchemaJson, setGeneratedSchemaJson] = useState('');
    const [mockResponseJson, setMockResponseJson] = useState('');
    const [mockStatusCode, setMockStatusCode] = useState(200);
    const [schemaLabel, setSchemaLabel] = useState('');
    const [schemaNotes, setSchemaNotes] = useState('');
    const [isMockEnabled, setIsMockEnabled] = useState(false);
    const [isValidated, setIsValidated] = useState(true);
    const [savingSchema, setSavingSchema] = useState(false);

    const activeShortCode = shortCode || activeItem?.short_url || '';

    useEffect(() => {
        if (!open) return;

        if (editingSchema) {
            setCurrentMethod(editingSchema.http_method || 'GET');
            setCurrentSubPath(editingSchema.sub_path || '');
            setGeneratedSchemaJson(
                editingSchema.response_schema
                    ? JSON.stringify(editingSchema.response_schema, null, 2)
                    : ''
            );
            setMockResponseJson(
                editingSchema.mock_response
                    ? JSON.stringify(editingSchema.mock_response, null, 2)
                    : ''
            );
            setMockStatusCode(editingSchema.mock_status_code || 200);
            setSchemaLabel(editingSchema.label || '');
            setSchemaNotes(editingSchema.notes || '');
            setIsMockEnabled(Boolean(editingSchema.is_mock_enabled));
            setIsValidated(Boolean(editingSchema.validated_at !== null));
            setSchemaTab('schema');
            return;
        }

        let parsedData: unknown = null;
        if (responseBody) {
            try {
                parsedData = JSON.parse(responseBody);
            } catch {
                parsedData = responseBody;
            }
        }

        const inferred = parsedData
            ? inferJsonSchema(parsedData)
            : {
                  $schema: 'http://json-schema.org/draft-07/schema#',
                  type: 'object',
                  properties: {},
              };

        setGeneratedSchemaJson(JSON.stringify(inferred, null, 2));
        setMockResponseJson(responseBody || '{\n  "message": "Mock Response"\n}');
        setMockStatusCode(responseStatus > 0 ? responseStatus : 200);
        setCurrentMethod(method || 'GET');
        const sub = cleanSubPath || '';
        setCurrentSubPath(sub);
        setSchemaLabel(sub ? `Endpoint /${sub}` : `Endpoint Root /${activeShortCode}`);
        setSchemaNotes('');
        setIsMockEnabled(false);
        setIsValidated(true);
        setSchemaTab('schema');
    }, [open, editingSchema, responseBody, responseStatus, cleanSubPath, shortCode, method, activeShortCode]);

    const handleSaveSchema = () => {
        if (!activeItem) {
            toast.error('Item Short URL tidak ditemukan.');
            return;
        }

        let parsedSchema: unknown = null;
        try {
            parsedSchema = JSON.parse(generatedSchemaJson);
        } catch {
            toast.error('Format JSON Schema tidak valid. Mohon periksa sintaks JSON.');
            return;
        }

        let parsedMock: unknown = null;
        try {
            parsedMock = JSON.parse(mockResponseJson);
        } catch {
            parsedMock = mockResponseJson;
        }

        setSavingSchema(true);
        router.post(
            storeSchemaPayload().url,
            {
                id: editingSchema?.id,
                item_short_id: activeItem.id,
                sub_path: currentSubPath,
                http_method: currentMethod,
                response_schema: parsedSchema as any,
                mock_response: parsedMock as any,
                mock_status_code: mockStatusCode,
                is_mock_enabled: isMockEnabled,
                is_validated: isValidated,
                label: schemaLabel,
                notes: schemaNotes,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSavingSchema(false);
                    handleClose(false);
                    toast.success('Schema Payload & Mock Response berhasil disimpan!');
                    onSuccess?.();
                },
                onError: (errors) => {
                    setSavingSchema(false);
                    toast.error('Gagal menyimpan schema payload', {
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
                            <DialogTitle className="text-lg flex items-center gap-2">
                                {editingSchema ? 'Edit Schema & Mock Response' : 'Generate Schema & Mock Response'}
                                {isValidating && (
                                    <RefreshCwIcon className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                                )}
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                Buat kontrak skema JSON terstruktur dan sediakan respons tiruan (mock) untuk endpoint ini
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {/* Endpoint Target Info Ribbon */}
                <div className="rounded-lg border bg-muted/40 p-3 flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-2">
                        <Badge className={getMethodColor(currentMethod)}>{currentMethod}</Badge>
                        <span className="font-mono font-semibold text-foreground">
                            /{activeShortCode}{currentSubPath ? `/${currentSubPath}` : ''}
                        </span>
                    </div>
                    <div className="text-muted-foreground font-mono text-[11px]">
                        Item ID: #{activeItem?.id} ({activeItem?.short_name})
                    </div>
                </div>

                {/* Tabs for Schema Modal */}
                <div className="flex border-b gap-4 text-sm mt-1 overflow-x-auto">
                    <button
                        type="button"
                        onClick={() => setSchemaTab('schema')}
                        className={`pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${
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
                        onClick={() => setSchemaTab('faker-form')}
                        className={`pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${
                            schemaTab === 'faker-form'
                                ? 'border-primary text-primary font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Wand2Icon className="h-3.5 w-3.5" />
                        2. Faker Form (PHP Builder)
                    </button>
                    <button
                        type="button"
                        onClick={() => setSchemaTab('mock')}
                        className={`pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${
                            schemaTab === 'mock'
                                ? 'border-primary text-primary font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <LayersIcon className="h-3.5 w-3.5" />
                        3. Mock Response Payload
                    </button>
                    <button
                        type="button"
                        onClick={() => setSchemaTab('settings')}
                        className={`pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${
                            schemaTab === 'settings'
                                ? 'border-primary text-primary font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Settings2Icon className="h-3.5 w-3.5" />
                        4. Validasi &amp; Pengaturan Mock
                    </button>
                </div>

                {/* Tab 1: Inferred JSON Schema */}
                {schemaTab === 'schema' && (
                    <div className="flex flex-col gap-2 pt-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="schema-editor" className="text-xs text-muted-foreground">
                                Format JSON Schema (Draft-07):
                            </Label>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 text-xs"
                                    onClick={() => {
                                        try {
                                            setGeneratedSchemaJson(
                                                JSON.stringify(JSON.parse(generatedSchemaJson), null, 2)
                                            );
                                        } catch {
                                            toast.error('JSON Schema tidak valid');
                                        }
                                    }}
                                >
                                    Format JSON
                                </Button>
                                <CopyButton text={generatedSchemaJson} label="Salin Schema" />
                            </div>
                        </div>
                        <textarea
                            id="schema-editor"
                            rows={12}
                            value={generatedSchemaJson}
                            onChange={(e) => setGeneratedSchemaJson(e.target.value)}
                            className="font-mono text-xs bg-zinc-950 text-zinc-200 dark:bg-zinc-900 border rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed"
                            placeholder="{}"
                        />
                        <p className="text-[11px] text-muted-foreground">
                            Skema ini otomatis dihasilkan berdasarkan tipe data respons API asli. Anda dapat menyesuaikannya sebelum menyimpan.
                        </p>
                    </div>
                )}

                {/* Tab 2: Faker Form Builder */}
                {schemaTab === 'faker-form' && (
                    <div className="pt-2">
                        <FakerFormTab
                            generatedSchemaJson={generatedSchemaJson}
                            onApplyMockJson={(mockJson) => {
                                setMockResponseJson(mockJson);
                                setSchemaTab('mock');
                            }}
                        />
                    </div>
                )}

                {/* Tab 2: Mock Payload */}
                {schemaTab === 'mock' && (
                    <div className="flex flex-col gap-2 pt-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="mock-editor" className="text-xs text-muted-foreground">
                                Isi Respons Tiruan (Fake / Mock Payload JSON):
                            </Label>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 text-xs"
                                    onClick={() => {
                                        try {
                                            setMockResponseJson(
                                                JSON.stringify(JSON.parse(mockResponseJson), null, 2)
                                            );
                                        } catch {
                                            toast.error('JSON Mock tidak valid');
                                        }
                                    }}
                                >
                                    Format JSON
                                </Button>
                                <CopyButton text={mockResponseJson} label="Salin Mock" />
                            </div>
                        </div>
                        <textarea
                            id="mock-editor"
                            rows={12}
                            value={mockResponseJson}
                            onChange={(e) => setMockResponseJson(e.target.value)}
                            className="font-mono text-xs bg-zinc-950 text-zinc-200 dark:bg-zinc-900 border rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed"
                            placeholder="{}"
                        />
                        <p className="text-[11px] text-muted-foreground">
                            Data di atas akan langsung dikembalikan oleh Gateway kepada client jika fitur Mock Response diaktifkan.
                        </p>
                    </div>
                )}

                {/* Tab 3: Settings & Validation */}
                {schemaTab === 'settings' && (
                    <div className="flex flex-col gap-4 pt-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="mock-status" className="text-xs">
                                    Mock HTTP Status Code
                                </Label>
                                <Input
                                    id="mock-status"
                                    type="number"
                                    value={mockStatusCode}
                                    onChange={(e) => setMockStatusCode(parseInt(e.target.value) || 200)}
                                    className="font-mono text-xs"
                                    min={100}
                                    max={599}
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="schema-label" className="text-xs">
                                    Label / Nama Skema
                                </Label>
                                <Input
                                    id="schema-label"
                                    type="text"
                                    value={schemaLabel}
                                    onChange={(e) => setSchemaLabel(e.target.value)}
                                    placeholder="Contoh: Master Program Studi"
                                    className="text-xs"
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="schema-notes" className="text-xs">
                                Catatan / Dokumentasi Endpoint (Opsional)
                            </Label>
                            <textarea
                                id="schema-notes"
                                rows={3}
                                value={schemaNotes}
                                onChange={(e) => setSchemaNotes(e.target.value)}
                                className="text-xs bg-background border rounded-md p-2.5 focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="Tambahkan catatan mengenai skema atau response ini..."
                            />
                        </div>

                        {/* Switches / Checkboxes */}
                        <div className="rounded-lg border p-4 bg-muted/20 flex flex-col gap-4">
                            <div className="flex items-start gap-3">
                                <Checkbox
                                    id="is-mock-enabled"
                                    checked={isMockEnabled}
                                    onCheckedChange={(checked) => setIsMockEnabled(Boolean(checked))}
                                    className="mt-0.5"
                                />
                                <div className="flex flex-col">
                                    <Label htmlFor="is-mock-enabled" className="text-xs font-semibold cursor-pointer">
                                        Aktifkan Mock Response Langsung pada Gateway
                                    </Label>
                                    <span className="text-[11px] text-muted-foreground">
                                        Jika dicentang, request ke <code className="font-mono text-primary">/{shortCode}/{cleanSubPath}</code> akan langsung merespons dengan data mock di atas tanpa mem-forward ke server backend asli.
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-start gap-3 border-t pt-3">
                                <Checkbox
                                    id="is-validated"
                                    checked={isValidated}
                                    onCheckedChange={(checked) => setIsValidated(Boolean(checked))}
                                    className="mt-0.5"
                                />
                                <div className="flex flex-col">
                                    <Label htmlFor="is-validated" className="text-xs font-semibold cursor-pointer">
                                        Validasi &amp; Setujui Skema Ini
                                    </Label>
                                    <span className="text-[11px] text-muted-foreground">
                                        Menandai skema ini sebagai tervalidasi oleh akun admin Anda saat ini agar siap dijadikan mock resmi.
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
                        disabled={savingSchema}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        onClick={handleSaveSchema}
                        disabled={savingSchema}
                        className="bg-primary text-primary-foreground"
                    >
                        {savingSchema ? (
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
