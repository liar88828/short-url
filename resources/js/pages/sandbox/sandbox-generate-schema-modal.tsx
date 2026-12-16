import { useState, useEffect } from 'react';
import { Link, router } from '@inertiajs/react';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import { schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { store as storeSchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { EvaBadge } from '@/components/evangelion/badge';
import { EvaButton } from '@/components/evangelion/button';
import { EvaDialog, EvaDialogContent, EvaDialogDescription, EvaDialogFooter, EvaDialogHeader, EvaDialogTitle } from '@/components/evangelion/dialog';
import { inferJsonSchema } from '@/lib/json-schema';
import { JsonSchemaTab } from '@/pages/item-shorts/json-schema-tab';
import { SandboxSchemaTab } from '@/pages/sandbox/sandbox-schema-tab';
import { SandboxSchemaSettingsTab } from '@/pages/sandbox/sandbox-schema-settings-tab';
import { toast } from 'sonner';
import { SparklesIcon, HistoryIcon, FileCodeIcon, Settings2Icon, CheckCircle2Icon, RefreshCwIcon, ExternalLinkIcon, ArrowRightIcon, ArrowLeftIcon } from 'lucide-react';
import type { ItemShort, SchemaPayload, UrlAccessLog } from '@/types';
import { useSandboxStore } from '@/stores/use-sandbox-store';
import { useSandboxSchemaFormStore } from '@/stores/use-sandbox-schema-form-store';
import { useSandboxSchemaJsonStore } from '@/stores/use-sandbox-schema-json-store';
import { useSchemaFormStore } from '@/stores/use-schema-form-store';

type SchemaTab = 'schema' | 'settings';

export interface GenerateSchemaModalProps {
    /** 'sandbox' = sandbox flow (stepper footer), 'log' = generate from access log. Default: 'sandbox' */
    mode?: 'sandbox' | 'log';
    onOpenChange: (open: boolean) => void;
    onClose?: () => void;
    onSuccess?: () => void;
    itemShort?: ItemShort;
    // log mode
    sourceLog?: UrlAccessLog | null;
    // sandbox mode
    selectedItem?: ItemShort;
    editingSchema?: SchemaPayload | null;
    method?: string;
    shortCode?: string;
    cleanSubPath?: string;
    responseBody?: string;
    responseStatus?: number;
}

export function getMethodColor(m: string): string {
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

export default function GenerateSchemaModal({
    mode = 'sandbox',
    onOpenChange,
    onClose,
    onSuccess,
    itemShort,
    sourceLog: initialSourceLog,
    selectedItem,
    editingSchema: initialEditingSchema,
    method,
    shortCode,
    cleanSubPath,
    responseBody,
    responseStatus,
}: GenerateSchemaModalProps) {
    const isSandbox = mode === 'sandbox';

    // ---- stores (all hooks called unconditionally; each mode only uses its own) ----
    const sandboxStore = useSandboxStore();
    const sandboxForm = useSandboxSchemaFormStore();
    const sandboxJson = useSandboxSchemaJsonStore();
    const logForm = useSchemaFormStore();

    const [schemaTab, setSchemaTab] = useState<SchemaTab>('schema');

    // ---- open / close ----
    const isControlledOpen = open !== undefined;
    const modalOpen = isControlledOpen;

    const handleClose = (isOpen: boolean) => {
        onOpenChange?.(isOpen);

        if (isSandbox && !isControlledOpen) {
            // sandboxStore.setIsSchemaModalOpen( isOpen );
        }

        if (!isOpen) {
            onClose?.();
        }
    };

    // ---- sandbox resolved values ----
    const activeItem = selectedItem || itemShort || (isSandbox ? sandboxStore.getSelectedItem() : null);
    const resolvedMethod = method ?? sandboxStore.method ?? 'GET';
    const resolvedShortCode = shortCode || activeItem?.short_url || sandboxStore.shortCode || '';
    const resolvedCleanSubPath = cleanSubPath ?? sandboxStore.getCleanSubPath();
    const resolvedResponseBody = responseBody !== undefined ? responseBody : sandboxStore.response?.body || '';
    const resolvedResponseStatus = responseStatus !== undefined ? responseStatus : sandboxStore.response?.status || 200;

    // ---- data fetching (null key = skipped) ----
    const baseEditingSchema = initialEditingSchema ?? sandboxStore.editingSchema; // prop wins, store fallback
    const { data: schemaData, isValidating: isValidatingSchema } = useSWR<{
        schema: SchemaPayload;
    }>(isSandbox && modalOpen && baseEditingSchema?.id ? `/schemas?id=${baseEditingSchema.id}` : null, fetcher, {
        fallbackData: baseEditingSchema ? { schema: baseEditingSchema } : undefined,
        revalidateOnFocus: false,
    });
    const { data: logData, isValidating: isValidatingLog } = useSWR<{
        log: UrlAccessLog;
    }>(!isSandbox && modalOpen && initialSourceLog?.id && itemShort?.id ? `/item-shorts/${itemShort.id}/logs/${initialSourceLog.id}` : null, fetcher, {
        fallbackData: initialSourceLog ? { log: initialSourceLog } : undefined,
        revalidateOnFocus: false,
    });
    const isValidating = isSandbox ? isValidatingSchema : isValidatingLog;

    const editingSchema = schemaData?.schema ?? baseEditingSchema;
    const sourceLog = logData?.log ?? initialSourceLog;

    // ---- normalized state ----
    const generatedSchemaJson = isSandbox ? sandboxJson.generatedSchemaJson : logForm.generatedSchemaJson;

    const sf = sandboxForm.form;
    const lf = logForm.form;
    const currentMethod = isSandbox ? sf.currentMethod : lf.schemaMethod;
    const currentSubPath = isSandbox ? sf.currentSubPath : lf.schemaSubPath;
    const schemaLabel = isSandbox ? sf.schemaLabel : lf.schemaLabel;
    const schemaNotes = isSandbox ? sf.schemaNotes : lf.schemaNotes;
    const isValidated = isSandbox ? sf.isValidated : lf.isValidated;
    const savingSchema = isSandbox ? sf.savingSchema : lf.isSavingSchema;
    const setSaving = (v: boolean) => (isSandbox ? sandboxForm.setFormField('savingSchema', v) : logForm.setFormField('isSavingSchema', v));

    const activeShortCode = resolvedShortCode;
    const activeCleanSubPath = currentSubPath || resolvedCleanSubPath || '';

    const [prevModalOpen, setPrevModalOpen] = useState(modalOpen);

    if (modalOpen !== prevModalOpen) {
        setPrevModalOpen(modalOpen);

        if (modalOpen) {
            setSchemaTab('schema');
        }
    }

    const { setForm: setSandboxForm } = sandboxForm;
    const { setGeneratedSchemaJson: setSandboxGeneratedSchemaJson } = sandboxJson;
    const { setForm: setLogForm, setGeneratedSchemaJson: setLogGeneratedSchemaJson } = logForm;

    // ---- init: sandbox ----
    useEffect(() => {
        if (!modalOpen || !isSandbox) return;

        if (editingSchema) {
            setSandboxGeneratedSchemaJson(editingSchema.response_schema ? JSON.stringify(editingSchema.response_schema, null, 2) : '');
            setSandboxForm({
                currentMethod: editingSchema.http_method || 'GET',
                currentSubPath: editingSchema.sub_path || '',
                schemaLabel: editingSchema.label || '',
                schemaNotes: editingSchema.notes || '',
                isValidated: Boolean(editingSchema.validated_at !== null),
                savingSchema: false,
            });

            return;
        }

        let parsedData: unknown = null;

        if (resolvedResponseBody) {
            try {
                parsedData = JSON.parse(resolvedResponseBody);
            } catch {
                parsedData = resolvedResponseBody;
            }
        }

        const inferred = parsedData
            ? inferJsonSchema(parsedData)
            : {
                  $schema: 'http://json-schema.org/draft-07/schema#',
                  type: 'object',
                  properties: {},
              };

        setSandboxGeneratedSchemaJson(JSON.stringify(inferred, null, 2));

        const sub = resolvedCleanSubPath || '';
        setSandboxForm({
            currentMethod: resolvedMethod || 'GET',
            currentSubPath: sub,
            schemaLabel: sub ? `Endpoint /${sub}` : `Endpoint Root /${resolvedShortCode}`,
            schemaNotes: '',
            isValidated: true,
            savingSchema: false,
        });
    }, [modalOpen, isSandbox, editingSchema, resolvedResponseBody, resolvedResponseStatus, resolvedCleanSubPath, resolvedShortCode, resolvedMethod, setSandboxForm, setSandboxGeneratedSchemaJson]);

    // ---- init: log ----
    useEffect(() => {
        if (!modalOpen || isSandbox || !sourceLog?.response_payload) return;

        try {
            const schema = inferJsonSchema(JSON.parse(sourceLog.response_payload));
            setLogGeneratedSchemaJson(JSON.stringify(schema, null, 2));

            setLogForm({
                schemaSubPath: sourceLog.sub_path ?? '',
                schemaMethod: sourceLog.http_method || 'GET',
                schemaLabel: `Schema dari Log #${sourceLog.id}`,
                schemaNotes: `Otomatis digenerate dari response payload log akses ID ${sourceLog.id} (${sourceLog.http_method} /${sourceLog.sub_path ?? ''}) pada ${new Date(sourceLog.accessed_at).toLocaleString('id-ID')}.`,
                isValidated: true,
                isSavingSchema: false,
            });
        } catch {
            toast.error('Gagal mem-parsing response payload sebagai JSON valid.');
        }
    }, [modalOpen, isSandbox, sourceLog, setLogForm, setLogGeneratedSchemaJson]);

    // ---- tabs / stepper ----
    const tabs = [
        {
            id: 'schema',
            Icon: FileCodeIcon,
            label: '1. Inferred JSON Schema',
            short: '1. Schema',
        },
        {
            id: 'settings',
            Icon: Settings2Icon,
            label: '2. Validasi & Pengaturan Schema',
            short: '2. Validasi & Pengaturan',
        },
    ] as const;
    const tabIdx = tabs.findIndex((t) => t.id === schemaTab);
    const prevTab = tabs[tabIdx - 1];
    const nextTab = tabs[tabIdx + 1];

    const goNext = () => {
        if (nextTab) setSchemaTab(nextTab.id);
    };

    // ---- save ----
    const handleSaveSchema = () => {
        if (!activeItem) {
            toast.error('Item Short URL tidak ditemukan.');

            return;
        }

        let parsedSchema: unknown = null;

        try {
            if (generatedSchemaJson.trim()) parsedSchema = JSON.parse(generatedSchemaJson);
        } catch {
            toast.error('Format JSON Schema tidak valid. Mohon periksa sintaks JSON.');

            return;
        }

        setSaving(true);
        router.post(
            storeSchemaPayload().url,
            {
                item_short_id: activeItem.id,
                sub_path: currentSubPath,
                http_method: currentMethod,
                response_schema: parsedSchema,
                label: isSandbox ? schemaLabel : schemaLabel || null,
                notes: isSandbox ? schemaNotes : schemaNotes || null,
                ...(isSandbox ? { id: editingSchema?.id, is_validated: isValidated } : { validated_by_me: isValidated }),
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
                    toast.error('Gagal menyimpan schema payload', {
                        description: Object.values(errors).flat().join(', '),
                    });
                },
            },
        );
    };

    const saveButton = (
        <EvaButton type="button" variant="primary" size="sm" onClick={handleSaveSchema} disabled={savingSchema} className="text-xs">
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
        </EvaButton>
    );

    if (!modalOpen) {
        return null;
    }

    return (
        <EvaDialog open={modalOpen} onOpenChange={handleClose}>
            <EvaDialogContent className="max-h-[92vh] min-w-5xl overflow-y-auto">
                <EvaDialogHeader>
                    <div className="flex items-center gap-2">
                        <div className="rounded-md bg-primary/10 p-1.5 text-primary">
                            <SparklesIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <EvaDialogTitle className="flex items-center gap-2 text-lg">
                                {isSandbox ? (editingSchema ? 'Edit Schema Payload' : 'Generate Schema Payload') : 'Generate Schema Payload'}
                                {isValidating && <RefreshCwIcon className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                            </EvaDialogTitle>
                            <EvaDialogDescription className="text-xs">
                                {isSandbox ? 'Buat atau perbarui kontrak skema JSON terstruktur untuk endpoint ini.' : 'Otomatis menginferensi JSON Schema (Draft-07) dari response payload.'}
                            </EvaDialogDescription>
                        </div>
                    </div>
                </EvaDialogHeader>

                {/* Endpoint Target Info Ribbon */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3 text-xs">
                    <div className="flex items-center gap-2">
                        <EvaBadge variant="monolith" className={getMethodColor(currentMethod)}>
                            {currentMethod}
                        </EvaBadge>
                        <span className="font-mono font-semibold text-foreground">
                            {isSandbox ? `/${activeShortCode}${currentSubPath ? `/${currentSubPath}` : ''}` : currentSubPath ? `/${currentSubPath}` : '(root path /)'}
                        </span>
                    </div>
                    {isSandbox ? (
                        <div className="font-mono text-[11px] text-muted-foreground">
                            Item ID: #{activeItem?.id} ({activeItem?.short_name})
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                            <HistoryIcon className="h-3.5 w-3.5 text-primary" />
                            Sumber: Log #{sourceLog?.id ?? '-'}
                        </div>
                    )}
                </div>

                {/* Tabs */}
                <div className="mt-1 flex gap-4 overflow-x-auto border-b text-sm">
                    {tabs.map(({ id, Icon, label }) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setSchemaTab(id)}
                            className={`flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                                schemaTab === id ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Icon className="h-3.5 w-3.5" />
                            {label}
                        </button>
                    ))}
                </div>

                {/* Tab 1: Inferred JSON Schema */}
                {schemaTab === 'schema' &&
                    (isSandbox ? (
                        <div className="space-y-3">
                            <SandboxSchemaTab />
                        </div>
                    ) : (
                        <JsonSchemaTab />
                    ))}

                {/* Tab 2: Settings & Validation */}
                {schemaTab === 'settings' && <SandboxSchemaSettingsTab shortCode={activeShortCode} cleanSubPath={activeCleanSubPath} />}

                <EvaDialogFooter className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    {isSandbox ? (
                        <>
                            {/* Left: Batal / Kembali */}
                            <div className="flex items-center gap-2">
                                {prevTab ? (
                                    <EvaButton type="button" variant="monolith" size="sm" onClick={() => setSchemaTab(prevTab.id)} className="text-xs">
                                        <ArrowLeftIcon className="mr-1.5 h-3.5 w-3.5" />
                                        Kembali: {prevTab.short}
                                    </EvaButton>
                                ) : (
                                    <EvaButton type="button" variant="monolith" size="sm" onClick={() => handleClose(false)} disabled={savingSchema}>
                                        Batal
                                    </EvaButton>
                                )}
                            </div>

                            {/* Right: Lanjut / Simpan */}
                            <div className="flex items-center gap-2">
                                {nextTab ? (
                                    <EvaButton type="button" variant="primary" size="sm" onClick={goNext} className="text-xs">
                                        Lanjut: {nextTab.short}
                                        <ArrowRightIcon className="ml-1.5 h-3.5 w-3.5" />
                                    </EvaButton>
                                ) : (
                                    <>
                                        <EvaButton type="button" variant="monolith" size="sm" onClick={() => handleClose(false)} disabled={savingSchema}>
                                            Batal
                                        </EvaButton>
                                        {saveButton}
                                    </>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            {itemShort ? (
                                <EvaButton variant="monolith" size="sm" asChild className="text-xs">
                                    <Link href={itemSchemas(itemShort.id).url}>
                                        <ExternalLinkIcon className="mr-1.5 h-3.5 w-3.5" />
                                        Buka Halaman Kelola Schema
                                    </Link>
                                </EvaButton>
                            ) : (
                                <div />
                            )}
                            <div className="flex items-center gap-2">
                                <EvaButton variant="monolith" size="sm" onClick={() => handleClose(false)}>
                                    Batal
                                </EvaButton>
                                {saveButton}
                            </div>
                        </>
                    )}
                </EvaDialogFooter>
            </EvaDialogContent>
        </EvaDialog>
    );
}
