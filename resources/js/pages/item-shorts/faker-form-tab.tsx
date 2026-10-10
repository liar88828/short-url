import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { FakerBackendResultModal } from './faker-backend-result-modal';
import { FakerCodePreview } from './faker-code-preview';
import { FakerFieldTable } from './faker-field-table';
import
{
    Wand2Icon,
    RefreshCwIcon,
    ChevronDownIcon,
    ChevronUpIcon,
 
} from 'lucide-react';
import { toast } from 'sonner';
import { useSchemaFormStore } from '@/stores/use-schema-form-store';
import { useSandboxSchemaFormStore } from '@/stores/use-sandbox-schema-form-store';
import { useSandboxSchemaJsonStore } from '@/stores/use-sandbox-schema-json-store';
import { useSandboxStore } from '@/stores/use-sandbox-store';
import { useFakerFormStore } from '@/stores/use-faker-form-store';
import { generatePhpArrayCode, generateMockFromFields, inferPhpFakerCode, generateNestedMockFromJson, } from '@/lib/faker-options';
 
export type FakerFormTabSource = 'item-short' | 'sandbox';

export interface FakerFormTabProps
{
    /** Which Zustand stores to read schema/form values from. */
    source?: FakerFormTabSource;
    generatedSchemaJson?: string;
    onApplyMockJson: ( mockJsonString: string ) => void;
    onBackToSchema?: () => void;
    className?: string;
    itemShortId?: number;
    schemaPayloadId?: number;
    subPath?: string;
    httpMethod?: string;
    label?: string;
    fakerDefinitionId?: number;
    onSavedFakerDefinition?: ( fakerDef: any ) => void;
}

const DEFAULT_SAMPLE_JSON = JSON.stringify(
    {
        status: 'TERAKREDITASI UNGGUL',
        data: [
            {
                id: 'bbe69078-8bf0-4200-a8ca-c0cc02983522',
                kode: 'KD-55201',
                nama_program_studi: 'Teknik Informatika',
                nama_program_studi_inggris: 'Teknik Informatika',
                nama_fakultas: 'TEKNIK',
                nama_jenjang_pendidikan: 'S1',
                status: 'TERAKREDITASI UNGGUL',
                idkejuruan: 'Sample idkejuruan 1',
                is_active: 1,
            },
        ],
    },
    null,
    2
);

export function FakerFormTab ( {
    source = 'item-short',
    generatedSchemaJson: generatedSchemaJsonProp,
    onApplyMockJson,
    onBackToSchema,
    className = '',
    itemShortId,
    schemaPayloadId: schemaPayloadIdProp,
    subPath: subPathProp,
    httpMethod: httpMethodProp,
    label: labelProp,
    fakerDefinitionId,
    onSavedFakerDefinition,
}: FakerFormTabProps )
{
    const itemShortSchemaJson = useSchemaFormStore( ( state ) => state.generatedSchemaJson );
    const itemShortForm = useSchemaFormStore( ( state ) => state.form );
    const sandboxSchemaJson = useSandboxSchemaJsonStore( ( state ) => state.generatedSchemaJson );
    const sandboxForm = useSandboxSchemaFormStore( ( state ) => state.form );
    const sandboxEditingSchemaId = useSandboxStore( ( state ) => state.editingSchema?.id );

    const isSandbox = source === 'sandbox';
    const schemaPayloadId = schemaPayloadIdProp ?? ( isSandbox ? sandboxEditingSchemaId : undefined );
    const generatedSchemaJson = generatedSchemaJsonProp ?? ( isSandbox ? sandboxSchemaJson : itemShortSchemaJson );
    const subPath = subPathProp ?? ( isSandbox ? sandboxForm.currentSubPath : itemShortForm.schemaSubPath );
    const httpMethod = httpMethodProp ?? ( ( isSandbox ? sandboxForm.currentMethod : itemShortForm.schemaMethod ) || 'GET' );
    const label = labelProp ?? ( isSandbox ? sandboxForm.schemaLabel : itemShortForm.schemaLabel );

    // Zustand Faker Form Store
    const {
        fields,
        isArrayWrapper,
        setIsArrayWrapper,
        arrayCount,
        setArrayCount,
        arrayCounts,
        setArrayCountForParent,
        sampleJsonInput,
        fieldMap,
        previewTab,
        showSyncPanel,
        setShowSyncPanel,
        activeFakerDefId,
        setActiveFakerDefId,
        backendResult,
        setBackendResult,
        initFromSchemaJson,
        applyFakerDefinition,
        validateForm,
    } = useFakerFormStore();

    // Local UI / interaction state
    const [ isSavingDb, setIsSavingDb ] = useState( false );
    const [ isAutoSaving, setIsAutoSaving ] = useState( false );
    const [ isTestingBackend, setIsTestingBackend ] = useState( false );
    const [ isBackendResultOpen, setIsBackendResultOpen ] = useState( false );

    const autoSaveTimerRef = useRef<NodeJS.Timeout | null>( null );

    useEffect( () =>
    {
        if ( fakerDefinitionId )
        {
            setActiveFakerDefId( fakerDefinitionId );
        }
    }, [ fakerDefinitionId, setActiveFakerDefId ] );

    // Extract initial properties when schema changes or is provided
    useEffect( () =>
    {
        if ( !generatedSchemaJson?.trim() ) return;
        initFromSchemaJson( generatedSchemaJson );
    }, [ generatedSchemaJson, initFromSchemaJson ] );

    // Fetch and sync existing FakerDefinition from the database
    useEffect( () =>
    {
        if ( !itemShortId && !schemaPayloadId && !fakerDefinitionId ) return;

        let isMounted = true;
        async function fetchFakerDef ()
        {
            try
            {
                const query = new URLSearchParams();
                if ( fakerDefinitionId ) query.set( 'faker_definition_id', String( fakerDefinitionId ) );
                if ( schemaPayloadId ) query.set( 'schema_payload_id', String( schemaPayloadId ) );
                if ( itemShortId ) query.set( 'item_short_id', String( itemShortId ) );
                if ( subPath ) query.set( 'sub_path', subPath.replace( /^\/+/, '' ) );
                if ( httpMethod ) query.set( 'http_method', httpMethod );

                const res = await fetch( `/faker-definitions?${ query.toString() }`, {
                    headers: { 'Accept': 'application/json' },
                } );

                if ( !res.ok ) return;
                const json = await res.json();
                if ( isMounted && json.success && json.faker_definition )
                {
                    applyFakerDefinition( json.faker_definition, generatedSchemaJson );
                }
            } catch
            {
                // ignore
            }
        }

        fetchFakerDef();

        return () =>
        {
            isMounted = false;
        };
    }, [ itemShortId, schemaPayloadId, fakerDefinitionId, subPath, httpMethod, generatedSchemaJson, applyFakerDefinition ] );

    const saveToServer = useCallback(
        async ( countsToSave: Record<string, number>, showToast: boolean = true ) =>
        {
            if ( !itemShortId )
            {
                if ( showToast ) toast.error( 'Item Short ID tidak ditemukan. Pastikan item short telah dipilih.' );
                return;
            }

            const check = validateForm( countsToSave );
            if ( !check.isValid )
            {
                if ( showToast )
                {
                    toast.error( check.errors[ 0 ] );
                }
                setIsAutoSaving( false );
                setIsSavingDb( false );
                return;
            }

            setIsAutoSaving( true );

            let sampleOutput: any = null;
            try
            {
                if ( sampleJsonInput.trim() )
                {
                    sampleOutput = JSON.parse( sampleJsonInput );
                } else if ( generatedSchemaJson?.trim() )
                {
                    sampleOutput = JSON.parse( generatedSchemaJson );
                }
            } catch
            {
                // ignore
            }

            try
            {
                const csrfToken = ( document.querySelector( 'meta[name="csrf-token"]' ) as HTMLMetaElement )?.content || '';
                const rawCount = Object.values( countsToSave )[ 0 ] ?? arrayCount ?? 3;
                const validCount = Math.min( 500, Math.max( 1, Number( rawCount ) || 3 ) );

                // Build hierarchical fieldMap for proper faker expression resolution
                const currentFieldMap: Record<string, string> = {};
                for ( const f of fields )
                {
                    const cleanKey = f.key ? f.key.trim() : '';
                    if ( cleanKey )
                    {
                        currentFieldMap[ cleanKey ] = f.fakerMethod;
                        if ( f.parentKey )
                        {
                            currentFieldMap[ `${ f.parentKey }.${ cleanKey }` ] = f.fakerMethod;
                        }
                    }
                }

                let codeToSave = '';
                if ( sampleJsonInput.trim() )
                {
                    try
                    {
                        const parsed = JSON.parse( sampleJsonInput );
                        codeToSave = inferPhpFakerCode( parsed, 0, currentFieldMap, countsToSave );
                    } catch
                    {
                        codeToSave = generatePhpArrayCode( fields, countsToSave );
                    }
                } else
                {
                    codeToSave = generatePhpArrayCode( fields, countsToSave );
                }

                const payload = {
                    id: activeFakerDefId || undefined,
                    item_short_id: itemShortId,
                    schema_payload_id: schemaPayloadId || undefined,
                    label: label || ( subPath ? `Faker /${ subPath }` : 'Faker Definition' ),
                    sub_path: subPath ? subPath.replace( /^\/+/, '' ) : undefined,
                    http_method: ( httpMethod || 'GET' ).toUpperCase(),
                    faker_fields: fields.map( ( f ) => ( {
                        key: f.key.trim(),
                        faker_method: f.fakerMethod,
                        parent_key: f.parentKey || undefined,
                        is_array_item: f.isArrayItem || Boolean( f.parentKey ),
                        depth: f.depth || 0,
                    } ) ),
                    target_arrays: Array.from( new Set( fields.map( ( f ) => f.parentKey ).filter( Boolean ) ) ),
                    php_code: codeToSave,
                    sample_output: sampleOutput,
                    item_count: validCount,
                    is_array: isArrayWrapper,
                };
                  

                const response = await fetch( '/faker-definitions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    body: JSON.stringify( payload ),
                } );

                const resData = await response.json();

                if ( response.ok )
                {
                    if ( resData.faker_definition?.id )
                    {
                        setActiveFakerDefId( resData.faker_definition.id );
                    }
                    if ( onSavedFakerDefinition && resData.faker_definition )
                    {
                        onSavedFakerDefinition( resData.faker_definition );
                    }
                    if ( showToast )
                    {
                        toast.success( `Faker Definition & Max Data (${ validCount } item) tersimpan di database!` );
                    }
                } else
                {
                    const errorMsg = resData.message || ( resData.errors ? Object.values( resData.errors ).flat().join( ', ' ) : 'Gagal menyimpan faker definition.' );
                    toast.error( errorMsg );
                }
            } catch ( err: any )
            {
                toast.error( `Gagal menyimpan: ${ err?.message || 'Network error' }` );
            } finally
            {
                setIsAutoSaving( false );
                setIsSavingDb( false );
            }
        },
        [ itemShortId, fields, sampleJsonInput, generatedSchemaJson, arrayCount, activeFakerDefId, schemaPayloadId, label, subPath, httpMethod, isArrayWrapper, onSavedFakerDefinition ]
    );

    function handleArrayCountChange ( parentName: string, count: number )
    {
        const validCount = isNaN( count ) ? 1 : Math.max( 1, Math.min( 500, count ) );
        setArrayCountForParent( parentName, validCount );
        const nextCounts = { ...arrayCounts, [ parentName ]: validCount };

        if ( autoSaveTimerRef.current )
        {
            clearTimeout( autoSaveTimerRef.current );
        }

        autoSaveTimerRef.current = setTimeout( () =>
        {
            saveToServer( nextCounts, true );
        }, 500 );
    }

    function handleGenerateAndApply ()
    {
        try
        {
            if ( previewTab === 'nested' && sampleJsonInput.trim() )
            {
                const parsed = JSON.parse( sampleJsonInput );
                const mockData = generateNestedMockFromJson( parsed, fieldMap, 0, arrayCounts );
                const jsonStr = JSON.stringify( mockData, null, 2 );
                onApplyMockJson( jsonStr );
                toast.success( 'Mock JSON berstruktur Nested berhasil digenerate dan diterapkan!' );
                return;
            }
        } catch
        {
            // fallback to flat mock
        }

        if ( fields.length === 0 )
        {
            toast.error( 'Tambahkan minimal 1 field faker.' );
            return;
        }

        const mockData = generateMockFromFields( fields, isArrayWrapper, arrayCount );
        const jsonStr = JSON.stringify( mockData, null, 2 );
        onApplyMockJson( jsonStr );

        toast.success( 'Mock JSON berhasil digenerate dari Faker Form dan diterapkan!' );
    }

    async function handleSaveToFakerDefinitions ()
    {
        const check = validateForm( arrayCounts );
        if ( !check.isValid )
        {
            toast.error( check.errors[ 0 ] );
            return;
        }

        if ( !itemShortId )
        {
            toast.error( 'Item Short ID tidak ditemukan. Pastikan item short telah dipilih.' );
            return;
        }

        setIsSavingDb( true );
        await saveToServer( arrayCounts, true );
    }

    async function handleTestBackendGenerate ()
    {
        setIsTestingBackend( true );

        let sampleOutput: any = null;
        try
        {
            if ( sampleJsonInput.trim() )
            {
                sampleOutput = JSON.parse( sampleJsonInput );
            } else if ( generatedSchemaJson?.trim() )
            {
                sampleOutput = JSON.parse( generatedSchemaJson );
            }
        } catch
        {
            // ignore
        }

        try
        {
            const csrfToken = ( document.querySelector( 'meta[name="csrf-token"]' ) as HTMLMetaElement )?.content || '';
            const rawCount = Object.values( arrayCounts )[ 0 ] ?? arrayCount ?? 1;
            const validCount = Math.min( 500, Math.max( 1, Number( rawCount ) || 1 ) );

            const payload = {
                schema_payload_id: schemaPayloadId || undefined,
                faker_definition_id: fakerDefinitionId || undefined,
                item_short_id: itemShortId || undefined,
                sub_path: subPath ? subPath.replace( /^\/+/, '' ) : undefined,
                http_method: ( httpMethod || 'GET' ).toUpperCase(),
                faker_fields: fields.map( ( f ) => ( {
                    key: f.key,
                    parent_key: f.parentKey || undefined,
                    faker_method: f.fakerMethod,
                } ) ),
                response_schema: sampleOutput,
                mock_response: sampleOutput,
                item_count: validCount,
                array_counts: arrayCounts,
                is_array: isArrayWrapper,
            };
            const response = await fetch( '/faker-definitions/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify( payload ),
            } );

            const resData = await response.json();

            if ( response.ok && resData.success )
            {
                console.log( {resData,payload} );
                setBackendResult( resData );
                setIsBackendResultOpen( true );
                toast.success( 'Mock data berhasil di-generate dari backend PHP!' );
            } else
            {
                const errorMsg = resData.message || ( resData.errors ? Object.values( resData.errors ).flat().join( ', ' ) : 'Gagal generate mock data dari backend.' );
                toast.error( errorMsg );
            }
        } catch ( err: any )
        {
            toast.error( err?.message || 'Terjadi kesalahan saat memanggil generate mock dari backend.' );
        } finally
        {
            setIsTestingBackend( false );
        }
    }
    
    return (
        <div className={ `flex flex-col gap-4 ${ className }` }>
            {/* Top Toolbar */ }
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border bg-gradient-to-r from-primary/5 via-primary/10 to-indigo-500/5 border-primary/20">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                        <Wand2Icon className="h-4 w-4" />
                    </div>
                    <div>
                        <h4 className="text-xs font-bold text-foreground">Faker Form &amp; Expression Selector</h4>
                        <p className="text-[11px] text-muted-foreground">
                            Pilih generator Faker PHP untuk setiap field dan hasilkan kode <code className="font-mono text-primary font-semibold">fake()-&gt;...</code>
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={ () => setShowSyncPanel( ( v ) => !v ) }
                        className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10"
                    >
                        <RefreshCwIcon className="mr-1 h-3 w-3" />
                        Sync from JSON Sample
                        { showSyncPanel ? <ChevronUpIcon className="ml-1 h-3 w-3" /> : <ChevronDownIcon className="ml-1 h-3 w-3" /> }
                    </Button>

                    <div className="flex items-center gap-1.5 text-xs bg-background/80 px-2.5 py-1 rounded-md border">
                        <label className="text-muted-foreground text-[11px]">Format Data:</label>
                        <button
                            type="button"
                            onClick={ () => setIsArrayWrapper( true ) }
                            className={ `px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${ isArrayWrapper ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                                }` }
                        >
                            Array ({ arrayCount } item)
                        </button>
                        <button
                            type="button"
                            onClick={ () => setIsArrayWrapper( false ) }
                            className={ `px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${ !isArrayWrapper ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                                }` }
                        >
                            Single Object
                        </button>
                    </div>

                    { isArrayWrapper && (
                        <div className="flex items-center gap-1 bg-background/80 px-2 py-1 rounded-md border text-xs">
                            <span className="text-[11px] text-muted-foreground">Jumlah:</span>
                            { [ 1, 3, 5, 10 ].map( ( n ) => (
                                <button
                                    key={ n }
                                    type="button"
                                    onClick={ () => setArrayCount( n ) }
                                    className={ `px-1.5 py-0.5 rounded text-[11px] font-mono ${ arrayCount === n ? 'bg-primary/20 text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
                                        }` }
                                >
                                    { n }
                                </button>
                            ) ) }
                        </div>
                    ) }
                </div>
            </div>

 
            {/* Field Table */}
            <FakerFieldTable
                isSavingDb={ isSavingDb }
                isAutoSaving={ isAutoSaving }
                generatedSchemaJson={ generatedSchemaJson }
                onSaveToDatabase={ handleSaveToFakerDefinitions }
                onArrayCountChange={ handleArrayCountChange }
            />

            {/* Generated Code Previews: Nested PHP Faker Array vs Flat PHP Faker */}
            <FakerCodePreview
                isTestingBackend={ isTestingBackend }
                onTestBackendGenerate={ handleTestBackendGenerate }
                onGenerateAndApply={ handleGenerateAndApply }
            />

            {/* Backend Generation Test Result Modal */}
            <FakerBackendResultModal
                open={ isBackendResultOpen }
                onOpenChange={ setIsBackendResultOpen }
                backendResult={ backendResult }
                isTestingBackend={ isTestingBackend }
                onReGenerate={ handleTestBackendGenerate }
                onApplyMockJson={ onApplyMockJson }
            />
        </div>
    );
}
