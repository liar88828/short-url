import { useState, useEffect } from 'react';
import { Link, router } from '@inertiajs/react';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import { schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { store as storeSchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import
{
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { inferJsonSchema, generateFakeDataFromSchema } from '@/lib/json-schema';
import { generateNestedMockFromJson, extractAllLeafFields } from '@/lib/faker-options';
import { FakerFormTab } from '@/pages/item-shorts/faker-form-tab';
import { JsonSchemaTab } from '@/pages/item-shorts/json-schema-tab';
import { FakerMockTab } from '@/pages/item-shorts/faker-mock-tab';
import { MockGatewaySettingsTab } from '@/pages/item-shorts/mock-gateway-settings-tab';
import { SandboxSchemaTab } from '@/pages/sandbox/sandbox-schema-tab';
import { SandboxMockTab } from '@/pages/sandbox/sandbox-mock-tab';
import { SandboxSchemaSettingsTab } from '@/pages/sandbox/sandbox-schema-settings-tab';
import { toast } from 'sonner';
import
{
    SparklesIcon,
    HistoryIcon,
    FileCodeIcon,
    LayersIcon,
    Settings2Icon,
    CheckCircle2Icon,
    RefreshCwIcon,
    Wand2Icon,
    DicesIcon,
    ExternalLinkIcon,
    ArrowRightIcon,
    ArrowLeftIcon,
} from 'lucide-react';
import type { ItemShort, SchemaPayload, UrlAccessLog } from '@/types';
import { useSandboxStore } from '@/stores/use-sandbox-store';
import { useSandboxSchemaFormStore } from '@/stores/use-sandbox-schema-form-store';
import { useSandboxSchemaJsonStore } from '@/stores/use-sandbox-schema-json-store';
import { useSchemaFormStore } from '@/stores/use-schema-form-store';
import { useSchemaMockJsonStore } from '@/stores/use-schema-mock-json-store';

type SchemaTab = 'schema' | 'faker-form' | 'mock' | 'faker' | 'settings';

export interface GenerateSchemaModalProps
{
    /** 'sandbox' = sandbox flow (stepper footer), 'log' = generate from access log. Default: 'sandbox' */
    mode?: 'sandbox' | 'log';
    open: boolean;
    onOpenChange: ( open: boolean ) => void;
    onClose?: () => void;
    onSuccess?: () => void;
    itemShort?: ItemShort | any;
    // log mode
    sourceLog?: UrlAccessLog | null;
    // sandbox mode
    selectedItem?: ItemShort | any;
    editingSchema?: SchemaPayload | any | null;
    method?: string;
    shortCode?: string;
    cleanSubPath?: string;
    responseBody?: string;
    responseStatus?: number;
}

export function getMethodColor ( m: SchemaTab | string ): string
{
    switch ( m.toUpperCase() )
    {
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

export default function GenerateSchemaModal ( {
    mode = 'sandbox',
    open,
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
}: GenerateSchemaModalProps )
{
    const isSandbox = mode === 'sandbox';

    // ---- stores (all hooks called unconditionally; each mode only uses its own) ----
    const sandboxStore = useSandboxStore();
    const sandboxForm = useSandboxSchemaFormStore();
    const sandboxJson = useSandboxSchemaJsonStore();
    const logForm = useSchemaFormStore();
    const logMock = useSchemaMockJsonStore();

    const [ schemaTab, setSchemaTab ] = useState<SchemaTab>( 'schema' );

    // ---- open / close ----
    const isControlledOpen = open !== undefined;
    const modalOpen = isControlledOpen;

    const handleClose = ( isOpen: boolean ) =>
    {
        onOpenChange?.( isOpen );
        if ( isSandbox && !isControlledOpen )
        {
            // sandboxStore.setIsSchemaModalOpen( isOpen );
        }
        if ( !isOpen )
        {
            onClose?.();
        }
    };

    // ---- sandbox resolved values ----
    const activeItem = selectedItem || itemShort || ( isSandbox ? sandboxStore.getSelectedItem() : null );
    const resolvedMethod = method ?? sandboxStore.method ?? 'GET';
    const resolvedShortCode = shortCode || activeItem?.short_url || sandboxStore.shortCode || '';
    const resolvedCleanSubPath = cleanSubPath ?? sandboxStore.getCleanSubPath();
    const resolvedResponseBody = responseBody !== undefined ? responseBody : ( sandboxStore.response?.body || '' );
    const resolvedResponseStatus = responseStatus !== undefined ? responseStatus : ( sandboxStore.response?.status || 200 );

    // ---- data fetching (null key = skipped) ----
    const baseEditingSchema = initialEditingSchema ?? sandboxStore.editingSchema; // prop wins, store fallback
    const { data: schemaData, isValidating: isValidatingSchema } = useSWR<{ schema: SchemaPayload }>(
        isSandbox && modalOpen && baseEditingSchema?.id ? `/schemas?id=${ baseEditingSchema.id }` : null,
        fetcher,
        {
            fallbackData: baseEditingSchema ? { schema: baseEditingSchema } : undefined,
            revalidateOnFocus: false,
        }
    );
    const { data: logData, isValidating: isValidatingLog } = useSWR<{ log: UrlAccessLog }>(
        !isSandbox && modalOpen && initialSourceLog?.id && itemShort?.id
            ? `/item-shorts/${ itemShort.id }/logs/${ initialSourceLog.id }`
            : null,
        fetcher,
        {
            fallbackData: initialSourceLog ? { log: initialSourceLog } : undefined,
            revalidateOnFocus: false,
        }
    );
    const isValidating = isSandbox ? isValidatingSchema : isValidatingLog;

    const editingSchema = schemaData?.schema ?? baseEditingSchema;
    const sourceLog = logData?.log ?? initialSourceLog;

    // ---- normalized state ----
    const generatedSchemaJson = isSandbox ? sandboxJson.generatedSchemaJson : logForm.generatedSchemaJson;
    // const setGeneratedSchemaJson = isSandbox ? sandboxJson.setGeneratedSchemaJson : logForm.setGeneratedSchemaJson;
    // single shared mock store so Mock Payload (3) and Mock Preview (4) see the same data
    const { mockResponseJson, setMockResponseJson } = logMock;

    const sf = sandboxForm.form;
    const lf = logForm.form;
    const currentMethod = isSandbox ? sf.currentMethod : lf.schemaMethod;
    const currentSubPath = isSandbox ? sf.currentSubPath : lf.schemaSubPath;
    const mockStatusCode = isSandbox ? sf.mockStatusCode : lf.mockStatusCode;
    const schemaLabel = isSandbox ? sf.schemaLabel : lf.schemaLabel;
    const schemaNotes = isSandbox ? sf.schemaNotes : lf.schemaNotes;
    const isMockEnabled = isSandbox ? sf.isMockEnabled : lf.isMockEnabled;
    const isValidated = isSandbox ? sf.isValidated : lf.isValidated;
    const savingSchema = isSandbox ? sf.savingSchema : lf.isSavingSchema;
    const setSaving = ( v: boolean ) => isSandbox
        ? sandboxForm.setFormField( 'savingSchema', v )
        : logForm.setFormField( 'isSavingSchema', v );

    const activeShortCode = resolvedShortCode;
    const activeCleanSubPath = currentSubPath || resolvedCleanSubPath || '';

    // ---- init: sandbox ----
    useEffect( () =>
    {
        if ( !modalOpen || !isSandbox ) return;

        if ( editingSchema )
        {
            sandboxJson.setGeneratedSchemaJson(
                editingSchema.response_schema
                    ? JSON.stringify( editingSchema.response_schema, null, 2 )
                    : ''
            );
            setMockResponseJson(
                editingSchema.mock_response
                    ? JSON.stringify( editingSchema.mock_response, null, 2 )
                    : ''
            );
            sandboxForm.setForm( {
                currentMethod: editingSchema.http_method || 'GET',
                currentSubPath: editingSchema.sub_path || '',
                mockStatusCode: editingSchema.mock_status_code || 200,
                schemaLabel: editingSchema.label || '',
                schemaNotes: editingSchema.notes || '',
                isMockEnabled: Boolean( editingSchema.is_mock_enabled ),
                isValidated: Boolean( editingSchema.validated_at !== null ),
                savingSchema: false,
            } );
            setSchemaTab( 'schema' );
            return;
        }

        let parsedData: unknown = null;
        if ( resolvedResponseBody )
        {
            try
            {
                parsedData = JSON.parse( resolvedResponseBody );
            } catch
            {
                parsedData = resolvedResponseBody;
            }
        }

        const inferred = parsedData
            ? inferJsonSchema( parsedData )
            : {
                $schema: 'http://json-schema.org/draft-07/schema#',
                type: 'object',
                properties: {},
            };

        sandboxJson.setGeneratedSchemaJson( JSON.stringify( inferred, null, 2 ) );

        let initialMockStr = resolvedResponseBody;
        if ( !initialMockStr && inferred )
        {
            try
            {
                initialMockStr = JSON.stringify( generateNestedMockFromJson( inferred ), null, 2 );
            } catch
            {
                initialMockStr = '{\n  "status": "success"\n}';
            }
        }
        setMockResponseJson( initialMockStr || '{\n  "status": "success"\n}' );

        const sub = resolvedCleanSubPath || '';
        sandboxForm.setForm( {
            mockStatusCode: resolvedResponseStatus > 0 ? resolvedResponseStatus : 200,
            currentMethod: resolvedMethod || 'GET',
            currentSubPath: sub,
            schemaLabel: sub ? `Endpoint /${ sub }` : `Endpoint Root /${ resolvedShortCode }`,
            schemaNotes: '',
            isMockEnabled: false,
            isValidated: true,
            savingSchema: false,
        } );
        setSchemaTab( 'schema' );
    }, [ modalOpen, isSandbox, editingSchema, resolvedResponseBody, resolvedResponseStatus, resolvedCleanSubPath, resolvedShortCode, resolvedMethod, sandboxForm.setForm, sandboxJson.setGeneratedSchemaJson, setMockResponseJson ] );

    // ---- init: log ----
    useEffect( () =>
    {
        if ( !modalOpen || isSandbox || !sourceLog?.response_payload ) return;

        try
        {
            const schema = inferJsonSchema( JSON.parse( sourceLog.response_payload ) );
            logForm.setGeneratedSchemaJson( JSON.stringify( schema, null, 2 ) );

            const mock = generateFakeDataFromSchema( schema, undefined, undefined, 3 );
            logMock.setMockResponseJson( JSON.stringify( mock, null, 2 ) );

            logForm.setForm( {
                schemaSubPath: sourceLog.sub_path ?? '',
                schemaMethod: sourceLog.http_method || 'GET',
                schemaLabel: `Schema & Mock dari Log #${ sourceLog.id }`,
                schemaNotes: `Otomatis digenerate dari response payload log akses ID ${ sourceLog.id } (${ sourceLog.http_method } /${ sourceLog.sub_path ?? '' }) pada ${ new Date( sourceLog.accessed_at ).toLocaleString( 'id-ID' ) }.`,
                mockStatusCode:
                    sourceLog.response_status && sourceLog.response_status >= 200 && sourceLog.response_status < 600
                        ? sourceLog.response_status
                        : 200,
                isMockEnabled: false,
                isValidated: true,
                fakeItemCount: 3,
                isSavingSchema: false,
            } );
            setSchemaTab( 'schema' );
        } catch
        {
            toast.error( 'Gagal mem-parsing response payload sebagai JSON valid.' );
        }
    }, [ modalOpen, isSandbox, sourceLog, logForm.setForm, logForm.setGeneratedSchemaJson, logMock.setMockResponseJson ] );

    // ---- tabs / stepper ----
    const tabs = [
        { id: 'schema', Icon: FileCodeIcon, label: '1. Inferred JSON Schema', short: '1. Schema' },
        { id: 'faker-form', Icon: Wand2Icon, label: '2. Faker Form (PHP Builder)', short: '2. Faker Form' },
        { id: 'mock', Icon: LayersIcon, label: '3. Mock Response Payload', short: '3. Mock Payload' },
        { id: 'faker', Icon: DicesIcon, label: '4. Mock Response Preview', short: '4. Mock Preview' },
        {
            id: 'settings',
            Icon: Settings2Icon,
            label: isSandbox ? '5. Validasi & Pengaturan Mock' : '5. Pengaturan Mock Gateway',
            short: '5. Validasi & Pengaturan',
        },
    ] as const;
    const tabIdx = tabs.findIndex( ( t ) => t.id === schemaTab );
    const prevTab = tabs[ tabIdx - 1 ];
    const nextTab = tabs[ tabIdx + 1 ];

    const goNext = () =>
    {
        // regenerate mock from schema + faker mapping when leaving the faker form
        if ( schemaTab === 'faker-form' && generatedSchemaJson?.trim() )
        {
            try
            {
                const parsed = JSON.parse( generatedSchemaJson );
                const fMap: Record<string, string> = {};
                extractAllLeafFields( parsed ).forEach( ( f ) =>
                {
                    fMap[ f.key ] = f.fakerMethod;
                } );
                setMockResponseJson( JSON.stringify( generateNestedMockFromJson( parsed, fMap, 0 ), null, 2 ) );
            } catch
            {
                // ignore
            }
        }
        if ( nextTab ) setSchemaTab( nextTab.id );
    };

    // ---- save ----
    const handleSaveSchema = () =>
    {
        if ( !activeItem )
        {
            toast.error( 'Item Short URL tidak ditemukan.' );
            return;
        }

        let parsedSchema: unknown = null;
        try
        {
            if ( generatedSchemaJson.trim() ) parsedSchema = JSON.parse( generatedSchemaJson );
        } catch
        {
            toast.error( 'Format JSON Schema tidak valid. Mohon periksa sintaks JSON.' );
            return;
        }

        let parsedMock: unknown = null;
        try
        {
            if ( mockResponseJson.trim() ) parsedMock = JSON.parse( mockResponseJson );
        } catch
        {
            if ( isSandbox )
            {
                parsedMock = mockResponseJson;
            } else
            {
                toast.error( 'Mock Response JSON tidak valid. Mohon periksa sintaks JSON.' );
                return;
            }
        }

        setSaving( true );
        router.post(
            storeSchemaPayload().url,
            {
                item_short_id: activeItem.id,
                sub_path: currentSubPath,
                http_method: currentMethod,
                response_schema: parsedSchema as any,
                mock_response: parsedMock as any,
                mock_status_code: mockStatusCode,
                is_mock_enabled: isMockEnabled,
                label: isSandbox ? schemaLabel : schemaLabel || null,
                notes: isSandbox ? schemaNotes : schemaNotes || null,
                ...( isSandbox
                    ? { id: editingSchema?.id, is_validated: isValidated }
                    : { validated_by_me: isValidated } ),
            },
            {
                preserveScroll: true,
                onSuccess: () =>
                {
                    setSaving( false );
                    handleClose( false );
                    toast.success( 'Schema Payload & Mock Response berhasil disimpan!' );
                    onSuccess?.();
                },
                onError: ( errors ) =>
                {
                    setSaving( false );
                    toast.error( 'Gagal menyimpan schema payload', {
                        description: Object.values( errors ).flat().join( ', ' ),
                    } );
                },
            }
        );
    };

    const saveButton = (
        <Button
            type="button"
            size="sm"
            onClick={ handleSaveSchema }
            disabled={ savingSchema }
            className="bg-primary text-primary-foreground text-xs"
        >
            { savingSchema ? (
                <>
                    <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Menyimpan...
                </>
            ) : (
                <>
                    <CheckCircle2Icon className="mr-1.5 h-3.5 w-3.5" />
                    { isSandbox ? 'Simpan Schema Payload' : 'Simpan Schema & Mock' }
                </>
            ) }
        </Button>
    );

    if ( !modalOpen )
    {
        return null;
    }

    return (
        <Dialog open={ modalOpen } onOpenChange={ handleClose }>
            <DialogContent className="min-w-5xl max-h-[92vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                            <SparklesIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <DialogTitle className="text-lg flex items-center gap-2">
                                { isSandbox
                                    ? ( editingSchema ? 'Edit Schema & Mock Response' : 'Generate Schema & Mock Response' )
                                    : 'Generate Schema & Synthetic Mock Data' }
                                { isValidating && (
                                    <RefreshCwIcon className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                                ) }
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                { isSandbox
                                    ? 'Buat kontrak skema JSON terstruktur dan sediakan respons tiruan (mock) untuk endpoint ini'
                                    : 'Otomatis menginferensi JSON Schema (Draft-07) dari response payload, kustomisasi Faker generator, dan menghasilkan respons palsu yang realistis.' }
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {/* Endpoint Target Info Ribbon */ }
                <div className="rounded-lg border bg-muted/40 p-3 flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-2">
                        <Badge className={ getMethodColor( currentMethod ) }>{ currentMethod }</Badge>
                        <span className="font-mono font-semibold text-foreground">
                            { isSandbox
                                ? `/${ activeShortCode }${ currentSubPath ? `/${ currentSubPath }` : '' }`
                                : ( currentSubPath ? `/${ currentSubPath }` : '(root path /)' ) }
                        </span>
                    </div>
                    { isSandbox ? (
                        <div className="text-muted-foreground font-mono text-[11px]">
                            Item ID: #{ activeItem?.id } ({ activeItem?.short_name })
                        </div>
                    ) : (
                        <div className="text-muted-foreground flex items-center gap-1.5">
                            <HistoryIcon className="h-3.5 w-3.5 text-primary" />
                            Sumber: Log #{ sourceLog?.id ?? '-' }
                        </div>
                    ) }
                </div>

                {/* Tabs */ }
                <div className="flex border-b gap-4 text-sm mt-1 overflow-x-auto">
                    { tabs.map( ( { id, Icon, label } ) => (
                        <button
                            key={ id }
                            type="button"
                            onClick={ () => setSchemaTab( id ) }
                            className={ `pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${ schemaTab === id
                                ? 'border-primary text-primary font-semibold'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                                }` }
                        >
                            <Icon className="h-3.5 w-3.5" />
                            { label }
                        </button>
                    ) ) }
                </div>

                {/* Tab 1: Inferred JSON Schema */ }
                { schemaTab === 'schema' && ( isSandbox ? (
                    <div className="space-y-3">
                        <SandboxSchemaTab />
                        <div className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                            <span className="text-xs text-muted-foreground">
                                Schema sudah sesuai? Lanjutkan ke generator ekspresi Faker PHP.
                            </span>
                        </div>
                    </div>
                ) : (
                    <JsonSchemaTab />
                ) ) }

                {/* Tab 2: Faker Form Builder */ }
                { schemaTab === 'faker-form' && (
                    <FakerFormTab
                        source={ isSandbox ? 'sandbox' : undefined }
                        itemShortId={ activeItem?.id }
                        schemaPayloadId={ editingSchema?.id }
                        fakerDefinitionId={ editingSchema?.faker_definition?.id ?? editingSchema?.faker_definition_id }
                        subPath={ currentSubPath }
                        httpMethod={ currentMethod }
                        label={ schemaLabel }
                        onApplyMockJson={ ( mockJson ) =>
                        {
                            setMockResponseJson( mockJson );
                            setSchemaTab( isSandbox ? 'mock' : 'faker' );
                        } }
                    />
                ) }

                {/* Tab 3: Mock Payload */ }
                { schemaTab === 'mock' && (
                    <div className="space-y-3">
                        <SandboxMockTab
                            mockResponseJson={ mockResponseJson }
                            setMockResponseJson={ setMockResponseJson }
                            itemShortId={ activeItem?.id }
                            schemaPayloadId={ editingSchema?.id }
                            subPath={ currentSubPath }
                            httpMethod={ currentMethod }
                            label={ schemaLabel }
                            generatedSchemaJson={ generatedSchemaJson }
                        />
                    </div>
                ) }

                {/* Tab 4: Faker Mock Preview */ }
                { schemaTab === 'faker' && (
                    <FakerMockTab />
                ) }

                {/* Tab 5: Settings & Validation */ }
                { schemaTab === 'settings' && ( isSandbox ? (
                    <SandboxSchemaSettingsTab
                        shortCode={ activeShortCode }
                        cleanSubPath={ activeCleanSubPath }
                    />
                ) : (
                    <MockGatewaySettingsTab />
                ) ) }

                <DialogFooter className="border-t pt-3 flex flex-wrap items-center justify-between gap-2">
                    { isSandbox ? (
                        <>
                            {/* Left: Batal / Kembali */ }
                            <div className="flex items-center gap-2">
                                { prevTab ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={ () => setSchemaTab( prevTab.id ) }
                                        className="text-xs"
                                    >
                                        <ArrowLeftIcon className="mr-1.5 h-3.5 w-3.5" />
                                        Kembali: { prevTab.short }
                                    </Button>
                                ) : (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                            onClick={ () => handleClose( false ) }
                                            disabled={ savingSchema }
                                        >
                                        Batal
                                    </Button>
                                ) }
                            </div>

                            {/* Right: Lanjut / Simpan */ }
                            <div className="flex items-center gap-2">
                                { nextTab ? (
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={ goNext }
                                        className="bg-primary text-primary-foreground text-xs"
                                    >
                                        Lanjut: { nextTab.short }
                                        <ArrowRightIcon className="ml-1.5 h-3.5 w-3.5" />
                                    </Button>
                                ) : (
                                    <>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={ () => handleClose( false ) }
                                            disabled={ savingSchema }
                                        >
                                            Batal
                                        </Button>
                                        { saveButton }
                                    </>
                                ) }
                            </div>
                        </>
                    ) : (
                        <>
                                <Button variant="ghost" size="sm" asChild className="text-xs">
                                    <Link href={ itemSchemas( itemShort.id ).url }>
                                        <ExternalLinkIcon className="mr-1.5 h-3.5 w-3.5" />
                                        Buka Halaman Kelola Schema & Mocks
                                    </Link>
                                </Button>
                                <div className="flex items-center gap-2">
                                    <Button variant="outline" size="sm" onClick={ () => handleClose( false ) }>
                                        Batal
                                    </Button>
                                    { saveButton }
                                </div>
                        </>
                    ) }
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
