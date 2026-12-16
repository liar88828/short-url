import { useState } from 'react';
import { router } from '@inertiajs/react';
import { store as storeSchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { EvaButton } from '@/components/evangelion/button';
import { EvaCheckbox } from '@/components/evangelion/checkbox';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { EvaInput } from '@/components/evangelion/input';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/copy-button';
import { inferJsonSchema } from '@/lib/json-schema';
import { toast } from 'sonner';
import { CheckCircle2Icon, FileCodeIcon, RefreshCwIcon, Settings2Icon, SparklesIcon } from 'lucide-react';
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

export function SchemaPayloadModal({ open, onOpenChange, onClose, itemShort, editingSchema, onSuccess }: SchemaPayloadModalProps) {
    const handleClose = (isOpen: boolean) => {
        onOpenChange?.(isOpen);

        if (!isOpen) {
            onClose?.();
        }
    };

    const [method, setMethod] = useState<HttpMethod>('GET');
    const [subPath, setSubPath] = useState('');
    const [schemaTab, setSchemaTab] = useState<'schema' | 'settings'>('schema');
    const [schemaJson, setSchemaJson] = useState('');
    const [isValidated, setIsValidated] = useState(true);
    const [label, setLabel] = useState('');
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);
    const [prevSyncKey, setPrevSyncKey] = useState<string | null>(null);
    const syncKey = open ? `${editingSchema?.id ?? 'new'}` : null;

    if (syncKey !== prevSyncKey) {
        setPrevSyncKey(syncKey);

        if (open) {
            if (editingSchema) {
                setMethod((editingSchema.http_method as HttpMethod) || 'GET');
                setSubPath(editingSchema.sub_path || '');
                setSchemaTab('schema');
                setSchemaJson(editingSchema.response_schema ? JSON.stringify(editingSchema.response_schema, null, 2) : '{\n  "type": "object"\n}');
                setIsValidated(Boolean(editingSchema.validated_at));
                setLabel(editingSchema.label || '');
                setNotes(editingSchema.notes || '');
            } else {
                setMethod('GET');
                setSubPath('');
                setSchemaTab('schema');
                const inferred = inferJsonSchema(DEFAULT_SAMPLE);
                setSchemaJson(JSON.stringify(inferred, null, 2));
                setIsValidated(true);
                setLabel('');
                setNotes('');
            }
        }
    }

    const handleSave = () => {
        let parsedSchema: unknown = null;

        try {
            parsedSchema = JSON.parse(schemaJson);
        } catch {
            toast.error('Format JSON Schema tidak valid. Mohon periksa kembali.');

            return;
        }

        setSaving(true);
        router.post(
            storeSchemaPayload().url,
            {
                id: editingSchema?.id,
                item_short_id: itemShort.id,
                sub_path: subPath.trim().replace(/^\/+/, ''),
                http_method: method,
                response_schema: parsedSchema,
                is_validated: isValidated,
                label: label,
                notes: notes,
            } as Parameters<typeof router.post>[1],
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSaving(false);
                    handleClose(false);
                    toast.success('Schema Payload berhasil disimpan!');
                    onSuccess?.();
                },
                onError: (errors) => {
                    setSaving(false);
                    toast.error('Gagal menyimpan schema', {
                        description: Object.values(errors).flat().join(', '),
                    });
                },
            },
        );
    };

    return (
        <EvaDialog open={open} onOpenChange={handleClose}>
            <EvaDialogContent className="max-h-[90vh] max-w-4xl min-w-3xl overflow-y-auto">
                <EvaDialogHeader>
                    <div className="flex items-center gap-2">
                        <div className="rounded-md bg-primary/10 p-1.5 text-primary">
                            <SparklesIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <EvaDialogTitle className="text-lg">{editingSchema ? 'Edit Schema Payload' : 'Buat Schema Payload'}</EvaDialogTitle>
                            <EvaDialogDescription className="text-xs">Konfigurasi JSON Schema untuk gateway endpoint.</EvaDialogDescription>
                        </div>
                    </div>
                </EvaDialogHeader>

                {/* Target Route Config Form */}
                <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/30 p-3.5 text-xs sm:grid-cols-12">
                    <div className="flex flex-col gap-1 sm:col-span-3">
                        <Label htmlFor="modal-method-select" className="text-[11px] font-semibold text-muted-foreground uppercase">
                            HTTP Method
                        </Label>
                        <select
                            id="modal-method-select"
                            value={method}
                            onChange={(e) => setMethod(e.target.value as HttpMethod)}
                            className="h-8 rounded-md border border-input bg-background px-2 text-xs font-semibold shadow-xs focus:ring-2 focus:ring-primary focus:outline-none"
                        >
                            <option value="GET">GET</option>
                            <option value="POST">POST</option>
                            <option value="PUT">PUT</option>
                            <option value="PATCH">PATCH</option>
                            <option value="DELETE">DELETE</option>
                        </select>
                    </div>

                    <div className="flex flex-col gap-1 sm:col-span-9">
                        <Label htmlFor="modal-subpath-input" className="text-[11px] font-semibold text-muted-foreground uppercase">
                            Sub Path Endpoint (opsional)
                        </Label>
                        <div className="flex h-8 items-center rounded-md border bg-background px-3 text-xs shadow-xs">
                            <span className="font-mono text-xs text-muted-foreground select-none">/{itemShort.short_url}/</span>
                            <input
                                id="modal-subpath-input"
                                type="text"
                                value={subPath}
                                onChange={(e) => setSubPath(e.target.value)}
                                placeholder="master-program-studi"
                                className="flex-1 bg-transparent px-1 font-mono text-xs text-foreground focus:outline-none"
                            />
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="mt-1 flex gap-4 border-b text-sm">
                    <button
                        type="button"
                        onClick={() => setSchemaTab('schema')}
                        className={`flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-medium transition-colors ${
                            schemaTab === 'schema' ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <FileCodeIcon className="h-3.5 w-3.5" />
                        1. Inferred JSON Schema
                    </button>
                    <button
                        type="button"
                        onClick={() => setSchemaTab('settings')}
                        className={`flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-medium transition-colors ${
                            schemaTab === 'settings' ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Settings2Icon className="h-3.5 w-3.5" />
                        2. Validasi &amp; Pengaturan
                    </button>
                </div>

                {/* Tab 1: JSON Schema */}
                {schemaTab === 'schema' && (
                    <div className="flex flex-col gap-2 pt-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Label htmlFor="modal-schema-json" className="text-xs text-muted-foreground">
                                Format JSON Schema (Draft-07):
                            </Label>
                            <div className="flex items-center gap-2">
                                <EvaButton
                                    type="button"
                                    variant="monolith"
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
                                </EvaButton>
                                <CopyButton text={schemaJson} label="Salin Schema" />
                            </div>
                        </div>
                        <textarea
                            id="modal-schema-json"
                            rows={11}
                            value={schemaJson}
                            onChange={(e) => setSchemaJson(e.target.value)}
                            className="rounded-md border bg-zinc-950 p-3 font-mono text-xs leading-relaxed text-zinc-200 focus:ring-2 focus:ring-primary focus:outline-none dark:bg-zinc-900"
                            placeholder="{}"
                        />
                        <div className="flex items-center justify-between pt-1">
                            <p className="text-[11px] text-muted-foreground">Mendefinisikan bentuk, field, dan tipe data dari payload respons API.</p>
                        </div>
                    </div>
                )}

                {/* Tab 2: Settings */}
                {schemaTab === 'settings' && (
                    <div className="flex flex-col gap-4 pt-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="modal-schema-title" className="text-xs">
                                Label / Nama Endpoint
                            </Label>
                            <EvaInput id="modal-schema-title" type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Contoh: Master Program Studi" className="text-xs" />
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
                                className="rounded-md border bg-background p-2.5 text-xs focus:ring-2 focus:ring-primary focus:outline-none"
                                placeholder="Catatan tambahan mengenai struktur data atau kondisi skema ini..."
                            />
                        </div>

                        {/* Toggles */}
                        <div className="flex flex-col gap-4 rounded-lg border bg-muted/20 p-4">
                            <div className="flex items-start gap-3">
                                <EvaCheckbox id="modal-toggle-validate" checked={isValidated} onCheckedChange={(checked) => setIsValidated(Boolean(checked))} className="mt-0.5" />
                                <div className="flex flex-col">
                                    <Label htmlFor="modal-toggle-validate" className="cursor-pointer text-xs font-semibold">
                                        Validasi &amp; Setujui Skema Ini
                                    </Label>
                                    <span className="text-[11px] text-muted-foreground">Menandai skema ini sebagai tervalidasi resmi oleh akun admin Anda saat ini.</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <EvaDialogFooter className="flex items-center justify-end gap-2 border-t pt-3">
                    <EvaButton type="button" variant="monolith" size="sm" onClick={() => handleClose(false)} disabled={saving}>
                        Batal
                    </EvaButton>
                    <EvaButton type="button" variant="primary" size="sm" onClick={handleSave} disabled={saving}>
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
                    </EvaButton>
                </EvaDialogFooter>
            </EvaDialogContent>
        </EvaDialog>
    );
}

export default SchemaPayloadModal;
