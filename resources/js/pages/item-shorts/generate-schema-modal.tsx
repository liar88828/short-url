import { useState, useEffect } from 'react';
import { Link, router } from '@inertiajs/react';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import { schemas as itemSchemas } from '@/actions/App/Http/Controllers/ItemShortController';
import { store as storeSchemaPayload } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { CopyButton } from '@/components/copy-button';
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
import { JsonSchemaTab } from './json-schema-tab';
import { FakerFormTab } from './faker-form-tab';
import { FakerMockTab } from './faker-mock-tab';
import { MockGatewaySettingsTab } from './mock-gateway-settings-tab';
import { toast } from 'sonner';
import
    {
        SparklesIcon,
        HistoryIcon,
        FileCodeIcon,
        Wand2Icon,
        DicesIcon,
        LayersIcon,
        RefreshCwIcon,
        CheckCircle2Icon,
        ExternalLinkIcon,
    } from 'lucide-react';
import type { ItemShort, SchemaPayload, UrlAccessLog } from '@/types';

// export interface UrlAccessLog {
//     id: number;
//     item_short_id: number;
//     http_method: string;
//     sub_path: string | null;
//     request_ip: string;
//     request_user_agent: string | null;
//     request_headers: Record<string, string> | null;
//     request_payload: string | null;
//     response_status: number | null;
//     response_headers: Record<string, string> | null;
//     response_payload: string | null;
//     response_duration_ms: number | null;
//     failure_reason: string | null;
//     accessed_at: string;
//     schema_payload?: SchemaPayload | null;
// }


export interface GenerateSchemaModalProps
{
    open: boolean;
    onClose?: () => void;
    onOpenChange?: ( open: boolean ) => void;
    itemShort: ItemShort;
    sourceLog: sourceLogType;
    onSuccess?: () => void;
}

export type sourceLogType = UrlAccessLog | null;

function MethodBadge ( { method }: { method: string } )
{
    const m = method.toUpperCase();
    const colors: Record<string, string> = {
        GET: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
        POST: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
        PUT: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
        PATCH: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
        DELETE: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    };

    return (
        <span
            className={ `inline-flex items-center font-mono text-[11px] font-semibold px-2 py-0.5 rounded border ${ colors[ m ] ?? 'bg-muted text-muted-foreground border-border'
                }` }
        >
            { m }
        </span>
    );
}

export function GenerateSchemaModal ( {
    open,
    onClose,
    onOpenChange,
    itemShort,
    sourceLog: initialSourceLog,
    onSuccess,
}: GenerateSchemaModalProps )
{
    const handleClose = ( isOpen: boolean ) =>
    {
        onOpenChange?.( isOpen );
        if ( !isOpen )
        {
            onClose?.();
        }
    };

    const shouldFetch = Boolean( open && initialSourceLog?.id && itemShort?.id );
    const { data: logData, isValidating } = useSWR<{ log: UrlAccessLog }>(
        shouldFetch ? `/item-shorts/${ itemShort.id }/logs/${ initialSourceLog?.id }` : null,
        fetcher,
        {
            fallbackData: initialSourceLog ? { log: initialSourceLog } : undefined,
            revalidateOnFocus: false,
        }
    );

    const sourceLog = logData?.log ?? initialSourceLog;

    const [ schemaTab, setSchemaTab ] = useState<'schema' | 'faker-form' | 'faker' | 'settings'>( 'schema' );
    const [ generatedSchemaJson, setGeneratedSchemaJson ] = useState( '' );
    const [ mockResponseJson, setMockResponseJson ] = useState( '' );
    const [ schemaSubPath, setSchemaSubPath ] = useState( '' );
    const [ schemaMethod, setSchemaMethod ] = useState( 'GET' );
    const [ schemaLabel, setSchemaLabel ] = useState( '' );
    const [ schemaNotes, setSchemaNotes ] = useState( '' );
    const [ isMockEnabled, setIsMockEnabled ] = useState( false );
    const [ isValidated, setIsValidated ] = useState( true );
    const [ mockStatusCode, setMockStatusCode ] = useState( 200 );
    const [ fakeItemCount, setFakeItemCount ] = useState( 3 );
    const [ isSavingSchema, setIsSavingSchema ] = useState( false );

    useEffect( () =>
    {
        if ( !open || !sourceLog || !sourceLog.response_payload ) return;

        try
        {
            const parsedPayload = JSON.parse( sourceLog.response_payload );
            const schema = inferJsonSchema( parsedPayload );
            const schemaString = JSON.stringify( schema, null, 2 );
            setGeneratedSchemaJson( schemaString );

            const mock = generateFakeDataFromSchema( schema, undefined, undefined, 3 );
            setMockResponseJson( JSON.stringify( mock, null, 2 ) );

            setSchemaSubPath( sourceLog.sub_path ?? '' );
            setSchemaMethod( sourceLog.http_method || 'GET' );
            setSchemaLabel( `Schema & Mock dari Log #${ sourceLog.id }` );
            setSchemaNotes(
                `Otomatis digenerate dari response payload log akses ID ${ sourceLog.id } (${ sourceLog.http_method } /${ sourceLog.sub_path ?? '' }) pada ${ new Date( sourceLog.accessed_at ).toLocaleString( 'id-ID' ) }.`
            );
            setMockStatusCode(
                sourceLog.response_status && sourceLog.response_status >= 200 && sourceLog.response_status < 600
                    ? sourceLog.response_status
                    : 200
            );
            setIsMockEnabled( false );
            setIsValidated( true );
            setSchemaTab( 'schema' );
            setFakeItemCount( 3 );
        } catch
        {
            toast.error( 'Gagal mem-parsing response payload sebagai JSON valid.' );
        }
    }, [ open, sourceLog ] );

    function handleReGenerateFakeData ( count: number = fakeItemCount )
    {
        try
        {
            const schema = JSON.parse( generatedSchemaJson );
            const fakeData = generateFakeDataFromSchema( schema, undefined, undefined, count );
            setMockResponseJson( JSON.stringify( fakeData, null, 2 ) );
            setFakeItemCount( count );
            toast.success( `Berhasil generate ${ count } data dummy fake dari schema!` );
        } catch
        {
            toast.error( 'Schema JSON tidak valid, perbaiki JSON Schema terlebih dahulu.' );
        }
    }

    function handleSaveSchema ()
    {
        let parsedSchema: Record<string, unknown> | null = null;
        let parsedMock: unknown = null;

        try
        {
            if ( generatedSchemaJson.trim() )
            {
                parsedSchema = JSON.parse( generatedSchemaJson );
            }
        } catch
        {
            toast.error( 'JSON Schema tidak valid. Mohon periksa sintaks JSON.' );
            return;
        }

        try
        {
            if ( mockResponseJson.trim() )
            {
                parsedMock = JSON.parse( mockResponseJson );
            }
        } catch
        {
            toast.error( 'Mock Response JSON tidak valid. Mohon periksa sintaks JSON.' );
            return;
        }

        setIsSavingSchema( true );
        router.post(
            storeSchemaPayload().url,
            {
                item_short_id: itemShort.id,
                sub_path: schemaSubPath,
                http_method: schemaMethod,
                response_schema: parsedSchema,
                mock_response: parsedMock,
                mock_status_code: mockStatusCode,
                is_mock_enabled: isMockEnabled,
                validated_by_me: isValidated,
                label: schemaLabel || null,
                notes: schemaNotes || null,
            },
            {
                preserveScroll: true,
                onSuccess: () =>
                {
                    setIsSavingSchema( false );
                    handleClose( false );
                    toast.success( 'Schema & Mock Response berhasil disimpan!' );
                    onSuccess?.();
                },
                onError: ( errors ) =>
                {
                    setIsSavingSchema( false );
                    const firstError = Object.values( errors )[ 0 ] as string;
                    toast.error( firstError || 'Gagal menyimpan schema.' );
                },
            }
        );
    }

    return (
        <Dialog open={ open } onOpenChange={ handleClose }>
            <DialogContent className="min-w-5xl max-h-[92vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary">
                            <SparklesIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <DialogTitle className="text-lg flex items-center gap-2">
                                Generate Schema &amp; Synthetic Mock Data
                                { isValidating && (
                                    <RefreshCwIcon className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                                ) }
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                Otomatis menginferensi JSON Schema (Draft-07) dari response payload, kustomisasi Faker generator, dan menghasilkan respons palsu yang realistis.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="flex flex-col gap-4 py-2">
                    {/* Target Endpoint Info */ }
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border bg-muted/30">
                        <div className="flex items-center gap-2">
                            <MethodBadge method={ schemaMethod } />
                            <span className="font-mono text-xs font-semibold text-foreground">
                                { schemaSubPath ? `/${ schemaSubPath }` : '(root path /)' }
                            </span>
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <HistoryIcon className="h-3.5 w-3.5 text-primary" />
                            Sumber: Log #{ sourceLog?.id ?? '-' }
                        </div>
                    </div>

                    {/* Navigation Tabs */ }
                    <div className="flex border-b border-border text-xs overflow-x-auto">
                        <button
                            type="button"
                            onClick={ () => setSchemaTab( 'schema' ) }
                            className={ `px-3.5 py-2.5 font-medium border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${ schemaTab === 'schema'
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
                            className={ `px-3.5 py-2.5 font-medium border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${ schemaTab === 'faker-form'
                                    ? 'border-primary text-primary font-semibold'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                                }` }
                        >
                            <Wand2Icon className="h-3.5 w-3.5" />
                            2. Faker Form (PHP Builder)
                        </button>
                        <button
                            type="button"
                            onClick={ () => setSchemaTab( 'faker' ) }
                            className={ `px-3.5 py-2.5 font-medium border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${ schemaTab === 'faker'
                                    ? 'border-primary text-primary font-semibold'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                                }` }
                        >
                            <DicesIcon className="h-3.5 w-3.5" />
                            3. Mock Response Preview
                        </button>
                        <button
                            type="button"
                            onClick={ () => setSchemaTab( 'settings' ) }
                            className={ `px-3.5 py-2.5 font-medium border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${ schemaTab === 'settings'
                                    ? 'border-primary text-primary font-semibold'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                                }` }
                        >
                            <LayersIcon className="h-3.5 w-3.5" />
                            4. Pengaturan Mock Gateway
                        </button>
                    </div>

                    {/* TAB 1: JSON Schema */ }
                    { schemaTab === 'schema' && (
                        <JsonSchemaTab
                            generatedSchemaJson={ generatedSchemaJson }
                            setGeneratedSchemaJson={ setGeneratedSchemaJson }
                        />
                    ) }

                    {/* TAB 2: Faker Form Builder */ }
                    { schemaTab === 'faker-form' && (
                        <FakerFormTab
                            generatedSchemaJson={ generatedSchemaJson }
                            onApplyMockJson={ ( mockJson ) =>
                            {
                                setMockResponseJson( mockJson );
                                setSchemaTab( 'faker' );
                            } }
                            itemShortId={ itemShort.id }
                            subPath={ schemaSubPath }
                            httpMethod={ schemaMethod }
                            label={ schemaLabel }
                        />
                    ) }

                    {/* TAB 3: Faker Mock Preview */ }
                    { schemaTab === 'faker' && (
                        <FakerMockTab
                            fakeItemCount={ fakeItemCount }
                            onReGenerateFakeData={ handleReGenerateFakeData }
                            mockResponseJson={ mockResponseJson }
                            setMockResponseJson={ setMockResponseJson }
                        />
                    ) }

                    {/* TAB 4: Mock Gateway Settings */ }
                    { schemaTab === 'settings' && (
                        <MockGatewaySettingsTab
                            schemaMethod={ schemaMethod }
                            setSchemaMethod={ setSchemaMethod }
                            schemaSubPath={ schemaSubPath }
                            setSchemaSubPath={ setSchemaSubPath }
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
                        />
                    ) }
                </div>

                <DialogFooter className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t">
                    <Button variant="ghost" size="sm" asChild className="text-xs">
                        <Link href={ itemSchemas( itemShort.id ).url }>
                            <ExternalLinkIcon className="mr-1.5 h-3.5 w-3.5" />
                            Buka Halaman Kelola Schema &amp; Mocks
                        </Link>
                    </Button>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={ () => handleClose( false ) }>
                            Batal
                        </Button>
                        <Button
                            variant="default"
                            size="sm"
                            disabled={ isSavingSchema }
                            onClick={ handleSaveSchema }
                            className="bg-primary hover:bg-primary/90"
                        >
                            <CheckCircle2Icon className="mr-1.5 h-3.5 w-3.5" />
                            { isSavingSchema ? 'Menyimpan...' : 'Simpan Schema & Mock' }
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default GenerateSchemaModal;
