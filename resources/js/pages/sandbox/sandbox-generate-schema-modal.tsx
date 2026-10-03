import { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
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
import { inferJsonSchema } from '@/lib/json-schema';
import { generateNestedMockFromJson, extractAllLeafFields } from '@/lib/faker-options';
import { FakerFormTab } from '@/pages/item-shorts/faker-form-tab';
import { SandboxSchemaTab } from '@/pages/sandbox/sandbox-schema-tab';
import { SandboxMockTab } from '@/pages/sandbox/sandbox-mock-tab';
import { SandboxSchemaSettingsTab } from '@/pages/sandbox/sandbox-schema-settings-tab';
import { toast } from 'sonner';
import
{
    SparklesIcon,
    FileCodeIcon,
    LayersIcon,
    Settings2Icon,
    CheckCircle2Icon,
    RefreshCwIcon,
    Wand2Icon,
    DicesIcon,
    ArrowRightIcon,
    ArrowLeftIcon,
} from 'lucide-react';
import type { ItemShort, SchemaPayload } from '@/types';

export interface SandboxGenerateSchemaModalProps
{
    open: boolean;
    onOpenChange?: ( open: boolean ) => void;
    onClose?: () => void;
    selectedItem?: ItemShort | any;
    itemShort?: ItemShort | any;
    editingSchema?: SchemaPayload | any | null;
    method?: string;
    shortCode?: string;
    cleanSubPath?: string;
    responseBody?: string;
    responseStatus?: number;
    onSuccess?: () => void;
}

function getMethodColor ( m: string ): string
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

export function SandboxGenerateSchemaModal ( {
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
}: SandboxGenerateSchemaModalProps )
{
    const handleClose = ( isOpen: boolean ) =>
    {
        onOpenChange?.( isOpen );
        if ( !isOpen )
        {
            onClose?.();
        }
    };

    const activeItem = selectedItem || itemShort;

    const shouldFetch = Boolean( open && initialEditingSchema?.id );
    const { data: schemaData, isValidating } = useSWR<{ schema: SchemaPayload }>(
        shouldFetch ? `/schemas?id=${ initialEditingSchema?.id }` : null,
        fetcher,
        {
            fallbackData: initialEditingSchema ? { schema: initialEditingSchema } : undefined,
            revalidateOnFocus: false,
        }
    );

    const editingSchema = schemaData?.schema ?? initialEditingSchema;

    const [ schemaTab, setSchemaTab ] = useState<'schema' | 'faker-form' | 'mock' | 'settings'>( 'schema' );
    const [ currentMethod, setCurrentMethod ] = useState( method );
    const [ currentSubPath, setCurrentSubPath ] = useState( cleanSubPath );
    const [ generatedSchemaJson, setGeneratedSchemaJson ] = useState( '' );
    const [ mockResponseJson, setMockResponseJson ] = useState( '' );
    const [ mockStatusCode, setMockStatusCode ] = useState( 200 );
    const [ schemaLabel, setSchemaLabel ] = useState( '' );
    const [ schemaNotes, setSchemaNotes ] = useState( '' );
    const [ isMockEnabled, setIsMockEnabled ] = useState( false );
    const [ isValidated, setIsValidated ] = useState( true );
    const [ savingSchema, setSavingSchema ] = useState( false );

    const activeShortCode = shortCode || activeItem?.short_url || '';
    const activeCleanSubPath = currentSubPath || cleanSubPath || '';

    useEffect( () =>
    {
        if ( !open ) return;

        if ( editingSchema )
        {
            setCurrentMethod( editingSchema.http_method || 'GET' );
            setCurrentSubPath( editingSchema.sub_path || '' );
            setGeneratedSchemaJson(
                editingSchema.response_schema
                    ? JSON.stringify( editingSchema.response_schema, null, 2 )
                    : ''
            );
            setMockResponseJson(
                editingSchema.mock_response
                    ? JSON.stringify( editingSchema.mock_response, null, 2 )
                    : ''
            );
            setMockStatusCode( editingSchema.mock_status_code || 200 );
            setSchemaLabel( editingSchema.label || '' );
            setSchemaNotes( editingSchema.notes || '' );
            setIsMockEnabled( Boolean( editingSchema.is_mock_enabled ) );
            setIsValidated( Boolean( editingSchema.validated_at !== null ) );
            setSchemaTab( 'schema' );
            return;
        }

        let parsedData: unknown = null;
        if ( responseBody )
        {
            try
            {
                parsedData = JSON.parse( responseBody );
            } catch
            {
                parsedData = responseBody;
            }
        }

        const inferred = parsedData
            ? inferJsonSchema( parsedData )
            : {
                $schema: 'http://json-schema.org/draft-07/schema#',
                type: 'object',
                properties: {},
            };

        setGeneratedSchemaJson( JSON.stringify( inferred, null, 2 ) );

        let initialMockStr = responseBody;
        if ( !initialMockStr && inferred )
        {
            try
            {
                const evalMock = generateNestedMockFromJson( inferred );
                initialMockStr = JSON.stringify( evalMock, null, 2 );
            } catch
            {
                initialMockStr = '{\n  "status": "success"\n}';
            }
        }
        setMockResponseJson( initialMockStr || '{\n  "status": "success"\n}' );
        setMockStatusCode( responseStatus > 0 ? responseStatus : 200 );
        setCurrentMethod( method || 'GET' );
        const sub = cleanSubPath || '';
        setCurrentSubPath( sub );
        setSchemaLabel( sub ? `Endpoint /${ sub }` : `Endpoint Root /${ activeShortCode }` );
        setSchemaNotes( '' );
        setIsMockEnabled( false );
        setIsValidated( true );
        setSchemaTab( 'schema' );
    }, [ open, editingSchema, responseBody, responseStatus, cleanSubPath, shortCode, method, activeShortCode ] );

    const handleGoToMockTab = () =>
    {
        try
        {
            if ( generatedSchemaJson.trim() )
            {
                const schema = JSON.parse( generatedSchemaJson );
                const mock = generateNestedMockFromJson( schema );
                setMockResponseJson( JSON.stringify( mock, null, 2 ) );
            }
        } catch
        {
            // keep existing mock
        }
        setSchemaTab( 'mock' );
    };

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
            parsedSchema = JSON.parse( generatedSchemaJson );
        } catch
        {
            toast.error( 'Format JSON Schema tidak valid. Mohon periksa sintaks JSON.' );
            return;
        }

        let parsedMock: unknown = null;
        try
        {
            parsedMock = JSON.parse( mockResponseJson );
        } catch
        {
            parsedMock = mockResponseJson;
        }

        setSavingSchema( true );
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
                onSuccess: () =>
                {
                    setSavingSchema( false );
                    handleClose( false );
                    toast.success( 'Schema Payload & Mock Response berhasil disimpan!' );
                    onSuccess?.();
                },
                onError: ( errors ) =>
                {
                    setSavingSchema( false );
                    toast.error( 'Gagal menyimpan schema payload', {
                        description: Object.values( errors ).flat().join( ', ' ),
                    } );
                },
            }
        );
    };

    return (
        <Dialog open={ open } onOpenChange={ handleClose }>
            <DialogContent className="min-w-5xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                            <SparklesIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <DialogTitle className="text-lg flex items-center gap-2">
                                { editingSchema ? 'Edit Schema & Mock Response' : 'Generate Schema & Mock Response' }
                                { isValidating && (
                                    <RefreshCwIcon className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                                ) }
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                Buat kontrak skema JSON terstruktur dan sediakan respons tiruan (mock) untuk endpoint ini
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {/* Endpoint Target Info Ribbon */ }
                <div className="rounded-lg border bg-muted/40 p-3 flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-2">
                        <Badge className={ getMethodColor( currentMethod ) }>{ currentMethod }</Badge>
                        <span className="font-mono font-semibold text-foreground">
                            /{ activeShortCode }{ currentSubPath ? `/${ currentSubPath }` : '' }
                        </span>
                    </div>
                    <div className="text-muted-foreground font-mono text-[11px]">
                        Item ID: #{ activeItem?.id } ({ activeItem?.short_name })
                    </div>
                </div>

                {/* Tabs for Schema Modal */ }
                <div className="flex border-b gap-4 text-sm mt-1 overflow-x-auto">
                    <button
                        type="button"
                        onClick={ () => setSchemaTab( 'schema' ) }
                        className={ `pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${ schemaTab === 'schema'
                            ? 'border-primary text-primary font-semibold'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }` }
                    >
                        <FileCodeIcon className="h-3.5 w-3.5" />
                        1. Inferred JSON Schema
                    </button>
                    <button
                        type="button"
                        onClick={ () => setSchemaTab( 'faker-form' ) }
                        className={ `pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${ schemaTab === 'faker-form'
                            ? 'border-primary text-primary font-semibold'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }` }
                    >
                        <Wand2Icon className="h-3.5 w-3.5" />
                        2. Faker Form (PHP Builder)
                    </button>
                    <button
                        type="button"
                        onClick={ () => setSchemaTab( 'mock' ) }
                        className={ `pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${ schemaTab === 'mock'
                            ? 'border-primary text-primary font-semibold'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }` }
                    >
                        <LayersIcon className="h-3.5 w-3.5" />
                        3. Mock Response Payload
                    </button>
                    <button
                        type="button"
                        onClick={ () => setSchemaTab( 'settings' ) }
                        className={ `pb-2.5 font-medium border-b-2 flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${ schemaTab === 'settings'
                            ? 'border-primary text-primary font-semibold'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }` }
                    >
                        <Settings2Icon className="h-3.5 w-3.5" />
                        4. Validasi &amp; Pengaturan Mock
                    </button>
                </div>

                {/* Tab 1: Inferred JSON Schema */ }
                { schemaTab === 'schema' && (
                    <div className="space-y-3">
                        <SandboxSchemaTab
                            generatedSchemaJson={ generatedSchemaJson }
                            setGeneratedSchemaJson={ setGeneratedSchemaJson }
                        />
                        <div className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                            <span className="text-xs text-muted-foreground">
                                Schema sudah sesuai? Lanjutkan ke generator ekspresi Faker PHP.
                            </span>
                            {/* <Button
                                type="button"
                                size="sm"
                                onClick={() => setSchemaTab('faker-form')}
                                className="h-8 text-xs bg-primary text-primary-foreground"
                            >
                                Lanjut: 2. Konfigurasi Faker
                                <ArrowRightIcon className="ml-1.5 h-3.5 w-3.5" />
                            </Button> */}
                        </div>
                    </div>
                ) }

                {/* Tab 2: Faker Form Builder */ }
                { schemaTab === 'faker-form' &&
                    (
                        <div className="space-y-3">
                            <FakerFormTab
                                generatedSchemaJson={ generatedSchemaJson }
                                onBackToSchema={ () => setSchemaTab( 'schema' ) }
                                onApplyMockJson={ ( mockJson ) =>
                                {
                                    setMockResponseJson( mockJson );
                                    setSchemaTab( 'mock' );
                                } }
                                itemShortId={ activeItem?.id }
                                schemaPayloadId={ editingSchema?.id }
                                subPath={ currentSubPath }
                                httpMethod={ currentMethod }
                                label={ schemaLabel }
                            />
                        {/* Bottom Step Navigation Bar */ }
                        {/* <div className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 mt-1">
                { onBackToSchema ? (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={ onBackToSchema }
                        className="h-8 text-xs"
                    >
                        <ArrowLeftIcon className="mr-1.5 h-3.5 w-3.5" />
                        Kembali: 1. Inferred Schema
                    </Button>
                ) : (
                    <div />
                ) }

                <Button
                    type="button"
                    size="sm"
                    onClick={ handleGenerateAndApply }
                    className="h-8 text-xs bg-primary text-primary-foreground shadow-xs"
                >
                    <SparklesIcon className="mr-1.5 h-3.5 w-3.5" />
                    Lanjut: 3. Mock Payload
                    <ArrowRightIcon className="ml-1.5 h-3.5 w-3.5" />
                </Button>
            </div> */}
                    </div>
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
                        {/* <div className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={ () => setSchemaTab( 'faker-form' ) }
                                className="h-8 text-xs"
                            >
                                <ArrowLeftIcon className="mr-1.5 h-3.5 w-3.5" />
                                Kembali: 2. Faker Form
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={ () => setSchemaTab( 'settings' ) }
                                className="h-8 text-xs bg-primary text-primary-foreground"
                            >
                                Lanjut: 4. Validasi &amp; Pengaturan
                                <ArrowRightIcon className="ml-1.5 h-3.5 w-3.5" />
                            </Button>
                        </div> */}
                    </div>
                ) }

                {/* Tab 4: Settings & Validation */ }
                { schemaTab === 'settings' && (
                    <SandboxSchemaSettingsTab
                        mockStatusCode={ mockStatusCode }
                        setMockStatusCode={ setMockStatusCode }
                        schemaLabel={ schemaLabel }
                        setSchemaLabel={ setSchemaLabel }
                        schemaNotes={ schemaNotes }
                        setSchemaNotes={ setSchemaNotes }
                        isMockEnabled={ isMockEnabled }
                        setIsMockEnabled={ setIsMockEnabled }
                        isValidated={ isValidated }
                        setIsValidated={ setIsValidated }
                        shortCode={ activeShortCode }
                        cleanSubPath={ activeCleanSubPath }
                    />
                ) }

                <DialogFooter className="border-t pt-3 flex flex-wrap items-center justify-between gap-2">
                    {/* Left: Back Buttons / Batal */ }
                    <div className="flex items-center gap-2">
                        { schemaTab === 'schema' && (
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

                        { schemaTab === 'faker-form' && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={ () => setSchemaTab( 'schema' ) }
                                className="text-xs"
                            >
                                <ArrowLeftIcon className="mr-1.5 h-3.5 w-3.5" />
                                Kembali: 1. Schema
                            </Button>
                        ) }

                        { schemaTab === 'mock' && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={ () => setSchemaTab( 'faker-form' ) }
                                className="text-xs"
                            >
                                <ArrowLeftIcon className="mr-1.5 h-3.5 w-3.5" />
                                Kembali: 2. Faker Form
                            </Button>
                        ) }

                        { schemaTab === 'settings' && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={ () => setSchemaTab( 'mock' ) }
                                className="text-xs"
                            >
                                <ArrowLeftIcon className="mr-1.5 h-3.5 w-3.5" />
                                Kembali: 3. Mock Payload
                            </Button>
                        ) }
                    </div>

                    {/* Right: Continue / Save Buttons */ }
                    <div className="flex items-center gap-2">
                        { schemaTab === 'schema' && (
                            <Button
                                type="button"
                                size="sm"
                                onClick={ () => setSchemaTab( 'faker-form' ) }
                                className="bg-primary text-primary-foreground text-xs"
                            >
                                Lanjut: 2. Konfigurasi Faker
                                <ArrowRightIcon className="ml-1.5 h-3.5 w-3.5" />
                            </Button>
                        ) }

                        { schemaTab === 'faker-form' && (
                            <Button
                                type="button"
                                size="sm"
                                onClick={ () =>
                                {
                                    if ( generatedSchemaJson?.trim() )
                                    {
                                        try
                                        {
                                            const parsed = JSON.parse( generatedSchemaJson );
                                            const fields = extractAllLeafFields( parsed );
                                            const fMap: Record<string, string> = {};
                                            fields.forEach( ( f ) =>
                                            {
                                                fMap[ f.key ] = f.fakerMethod;
                                            } );
                                            const mock = generateNestedMockFromJson( parsed, fMap, 0 );
                                            setMockResponseJson( JSON.stringify( mock, null, 2 ) );
                                        } catch
                                        {
                                            // ignore
                                        }
                                    }
                                    setSchemaTab( 'mock' );
                                } }
                                className="bg-primary text-primary-foreground text-xs"
                            >
                                Lanjut: 3. Mock Payload
                                <ArrowRightIcon className="ml-1.5 h-3.5 w-3.5" />
                            </Button>
                        ) }

                        { schemaTab === 'mock' && (
                            <Button
                                type="button"
                                size="sm"
                                onClick={ () => setSchemaTab( 'settings' ) }
                                className="bg-primary text-primary-foreground text-xs"
                            >
                                Lanjut: 4. Validasi &amp; Pengaturan
                                <ArrowRightIcon className="ml-1.5 h-3.5 w-3.5" />
                            </Button>
                        ) }

                        { schemaTab === 'settings' && (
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
                                            Simpan Schema Payload
                                        </>
                                    ) }
                                </Button>
                            </>
                        ) }
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
