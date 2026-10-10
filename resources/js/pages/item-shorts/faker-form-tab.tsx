import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/copy-button';
import
{
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import
{
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import
{
    CodeIcon,
    PlusIcon,
    Trash2Icon,
    SparklesIcon,
    Wand2Icon,
    RefreshCwIcon,
    LayersIcon,
    FileJsonIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    FileCode2Icon,
    ArrowLeftIcon,
    ArrowRightIcon,
    SaveIcon,
    DatabaseIcon,
    ServerIcon,
    RotateCcwIcon,
    CheckCircle2Icon,
    AlertCircleIcon,
    AlertTriangleIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { useSchemaFormStore } from '@/stores/use-schema-form-store';
import { useSandboxSchemaFormStore } from '@/stores/use-sandbox-schema-form-store';
import { useSandboxSchemaJsonStore } from '@/stores/use-sandbox-schema-json-store';
import { useSandboxStore } from '@/stores/use-sandbox-store';

import
{
    type FakerFieldRule,
    FAKER_METHOD_OPTIONS,
    suggestFakerMethod,
    suggestFakerMethodForValue,
    evaluateFakerRule,
    generatePhpArrayCode,
    generateMockFromFields,
    inferPhpFakerCode,
    extractFieldsFromSample,
    extractAllLeafFields,
    generateNestedMockFromJson,
} from '@/lib/faker-options';

export type { FakerFieldRule };
export
{
    FAKER_METHOD_OPTIONS,
    suggestFakerMethod,
    suggestFakerMethodForValue,
    evaluateFakerRule,
    generatePhpArrayCode,
    generateMockFromFields,
    inferPhpFakerCode,
    extractFieldsFromSample,
    extractAllLeafFields,
    generateNestedMockFromJson,
};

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
    const [ isSavingDb, setIsSavingDb ] = useState<boolean>( false );
    const [ isAutoSaving, setIsAutoSaving ] = useState<boolean>( false );
    const [ activeFakerDefId, setActiveFakerDefId ] = useState<number | undefined>( fakerDefinitionId );
    const autoSaveTimerRef = useRef<NodeJS.Timeout | null>( null );

    useEffect( () =>
    {
        if ( fakerDefinitionId )
        {
            setActiveFakerDefId( fakerDefinitionId );
        }
    }, [ fakerDefinitionId ] );

    const [ isTestingBackend, setIsTestingBackend ] = useState<boolean>( false );
    const [ backendResult, setBackendResult ] = useState<{
        success: boolean;
        source?: string;
        label?: string;
        data?: unknown;
        message?: string;
    } | null>( null );
    const [ isBackendResultOpen, setIsBackendResultOpen ] = useState<boolean>( false );
    const [ fields, setFields ] = useState<FakerFieldRule[]>( () =>
    {
        if ( generatedSchemaJson?.trim() )
        {
            try
            {
                const parsed = JSON.parse( generatedSchemaJson );
                const extracted = extractAllLeafFields( parsed );
                if ( extracted.length > 0 ) return extracted;
            } catch
            {
                // ignore
            }
        }
        return [
            { key: 'name', fakerMethod: 'fake()->name()' },
            { key: 'email', fakerMethod: 'fake()->unique()->safeEmail()' },
            { key: 'phone', fakerMethod: 'fake()->phoneNumber()' },
            { key: 'address', fakerMethod: 'fake()->address()' },
            { key: 'bio', fakerMethod: 'fake()->paragraph()' },
            { key: 'age', fakerMethod: 'fake()->numberBetween(18, 30)' },
        ];
    } );

    const [ isArrayWrapper, setIsArrayWrapper ] = useState<boolean>( true );
    const [ arrayCount, setArrayCount ] = useState<number>( 3 );
    const [ newFieldKey, setNewFieldKey ] = useState<string>( '' );

    // State for individual array counts per parent container (e.g. data: 48)
    const [ arrayCounts, setArrayCounts ] = useState<Record<string, number>>( () =>
    {
        if ( generatedSchemaJson?.trim() )
        {
            try
            {
                const parsed = JSON.parse( generatedSchemaJson );
                const counts: Record<string, number> = {};
                if ( parsed.properties )
                {
                    for ( const [ k, v ] of Object.entries( parsed.properties as Record<string, any> ) )
                    {
                        if ( v.type === 'array' || v.items )
                        {
                            const match = ( v.description || '' ).match( /Array of (\d+) items/i );
                            counts[ k ] = match ? parseInt( match[ 1 ], 10 ) : 48;
                        }
                    }
                }
                return Object.keys( counts ).length > 0 ? counts : { data: 48 };
            } catch
            {
                // ignore
            }
        }
        return { data: 48 };
    } );

    // Sync & Nested PHP Faker Generator State
    const [ showSyncPanel, setShowSyncPanel ] = useState<boolean>( true );
    const [ sampleJsonInput, setSampleJsonInput ] = useState<string>( () =>
    {
        if ( generatedSchemaJson?.trim() )
        {
            try
            {
                const parsed = JSON.parse( generatedSchemaJson );
                return JSON.stringify( parsed, null, 2 );
            } catch
            {
                return generatedSchemaJson;
            }
        }
        return DEFAULT_SAMPLE_JSON;
    } );
    const [ nestedPhpCode, setNestedPhpCode ] = useState<string>( '' );
    const [ previewTab, setPreviewTab ] = useState<'nested' | 'flat'>( 'nested' );

    // Build field mapping lookup from the field table
    const fieldMap: Record<string, string> = {};
    for ( const f of fields )
    {
        fieldMap[ f.key ] = f.fakerMethod;
        if ( f.parentKey )
        {
            fieldMap[ `${ f.parentKey }.${ f.key }` ] = f.fakerMethod;
        }
    }

    // Generate PHP array code string for flat / structured fields
    const generatedFlatPhpCode = generatePhpArrayCode( fields, arrayCounts );

    // Automatically recompute nested PHP code when fields, sample, or array counts change
    useEffect( () =>
    {
        try
        {
            const parsed = JSON.parse( sampleJsonInput );
            setNestedPhpCode( inferPhpFakerCode( parsed, 0, fieldMap, arrayCounts ) );
        } catch
        {
            // ignore
        }
    }, [ fields, sampleJsonInput, arrayCounts ] );

    // Extract initial properties when schema changes or is provided
    useEffect( () =>
    {
        if ( !generatedSchemaJson?.trim() ) return;

        try
        {
            const schema = JSON.parse( generatedSchemaJson );
            const formatted = JSON.stringify( schema, null, 2 );
            setSampleJsonInput( formatted );

            // Extract array counts from schema description
            const extractedCounts: Record<string, number> = {};
            if ( schema.properties )
            {
                for ( const [ k, v ] of Object.entries( schema.properties as Record<string, any> ) )
                {
                    if ( v.type === 'array' || v.items )
                    {
                        const match = ( v.description || '' ).match( /Array of (\d+) items/i );
                        if ( match )
                        {
                            extractedCounts[ k ] = parseInt( match[ 1 ], 10 );
                        }
                    }
                }
            }
            if ( Object.keys( extractedCounts ).length > 0 )
            {
                setArrayCounts( ( prev ) => ( { ...prev, ...extractedCounts } ) );
            }

            const { fields: syncedFields, isArray, arrayCount: extractedCount, nestedPhpCode: code } = extractFieldsFromSample( schema, extractedCounts );
            if ( syncedFields.length > 0 )
            {
                setFields( syncedFields );
            }
            setIsArrayWrapper( isArray );
            if ( Object.keys( extractedCounts ).length > 0 )
            {
                setArrayCount( extractedCount );
            }
            setNestedPhpCode( code );
        } catch
        {
            // keep fallback defaults
        }
    }, [ generatedSchemaJson ] );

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
                    const def = json.faker_definition;
                    if ( def.id ) setActiveFakerDefId( def.id );
                    if ( def.item_count !== undefined && def.item_count !== null )
                    {
                        const count = Number( def.item_count );
                        setArrayCount( count );
                        setArrayCounts( ( prev ) =>
                        {
                            const next = { ...prev };
                            for ( const key of Object.keys( next ) )
                            {
                                next[ key ] = count;
                            }
                            if ( !next.data ) next.data = count;
                            return next;
                        } );
                    }
                    if ( def.faker_fields && Array.isArray( def.faker_fields ) && def.faker_fields.length > 0 )
                    {
                        const schemaLeafs = generatedSchemaJson?.trim() ? ( () =>
                        {
                            try { return extractAllLeafFields( JSON.parse( generatedSchemaJson ) ); } catch { return []; }
                        } )() : [];
                        const schemaLeafMap = new Map( schemaLeafs.map( ( sl ) => [ sl.key, sl ] ) );

                        setFields( def.faker_fields.map( ( f: any ) =>
                        {
                            const schemaMatch = schemaLeafMap.get( f.key );
                            return {
                                key: f.key,
                                fakerMethod: f.faker_method || f.fakerMethod || 'fake()->word()',
                                parentKey: f.parent_key || f.parentKey || schemaMatch?.parentKey || undefined,
                                isArrayItem: f.is_array_item || f.isArrayItem || Boolean( f.parent_key || f.parentKey || schemaMatch?.parentKey ),
                                depth: f.depth || schemaMatch?.depth || ( ( f.parent_key || f.parentKey || schemaMatch?.parentKey ) ? 1 : 0 ),
                            };
                        } ) );
                    }
                    if ( def.is_array !== undefined && def.is_array !== null )
                    {
                        setIsArrayWrapper( Boolean( def.is_array ) );
                    }
                    if ( def.php_code )
                    {
                        setNestedPhpCode( def.php_code );
                    }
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
    }, [ itemShortId, schemaPayloadId, fakerDefinitionId, subPath, httpMethod ] );

    // Real-time client-side validation for Faker configuration before saving
    function validateForm ( countsToCheck: Record<string, number> = arrayCounts ): {
        isValid: boolean;
        errors: string[];
        fieldErrors: Record<number, string>;
        countErrors: Record<string, string>;
    }
    {
        const errors: string[] = [];
        const fieldErrors: Record<number, string> = {};
        const countErrors: Record<string, string> = {};

        if ( !fields || fields.length === 0 )
        {
            errors.push( 'Minimal harus ada 1 field Faker yang didefinisikan.' );
        }

        const seenKeys = new Map<string, number>();
        fields.forEach( ( f, idx ) =>
        {
            const rawKey = f.key ? f.key.trim() : '';
            if ( !rawKey )
            {
                const err = `Field #${ idx + 1 }: nama key tidak boleh kosong.`;
                fieldErrors[ idx ] = err;
                errors.push( err );
                return;
            }

            const scopeKey = f.parentKey ? `${ f.parentKey }.${ rawKey }` : rawKey;
            if ( seenKeys.has( scopeKey ) )
            {
                const prevIdx = seenKeys.get( scopeKey )! + 1;
                const err = `Field '${ rawKey }' duplikat dengan baris #${ prevIdx }.`;
                fieldErrors[ idx ] = err;
                errors.push( err );
            } else
            {
                seenKeys.set( scopeKey, idx );
            }

            if ( !f.fakerMethod || !f.fakerMethod.trim() )
            {
                const err = `Faker method untuk field '${ rawKey }' belum dipilih.`;
                fieldErrors[ idx ] = err;
                errors.push( err );
            }
        } );

        Object.entries( countsToCheck ).forEach( ( [ parentName, count ] ) =>
        {
            if ( isNaN( count ) || count < 1 || count > 500 )
            {
                const err = `Max data untuk '${ parentName }' harus di antara 1 dan 500.`;
                countErrors[ parentName ] = err;
                errors.push( err );
            }
        } );

        if ( sampleJsonInput.trim() )
        {
            try
            {
                JSON.parse( sampleJsonInput );
            } catch
            {
                errors.push( 'Sample JSON tidak valid. Perbaiki format JSON di panel Sample.' );
            }
        }

        return {
            isValid: errors.length === 0,
            errors,
            fieldErrors,
            countErrors,
        };
    }

    const validation = validateForm( arrayCounts );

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
        const nextCounts = { ...arrayCounts, [ parentName ]: count };
        setArrayCounts( nextCounts );

        if ( autoSaveTimerRef.current )
        {
            clearTimeout( autoSaveTimerRef.current );
        }

        autoSaveTimerRef.current = setTimeout( () =>
        {
            saveToServer( nextCounts, true );
        }, 500 );
    }

    function handleFieldChange ( index: number, newFakerMethod: string )
    {
        setFields( ( prev ) =>
        {
            const next = [ ...prev ];
            next[ index ] = { ...next[ index ], fakerMethod: newFakerMethod };
            return next;
        } );
    }

    function handleFieldNameChange ( index: number, newKey: string )
    {
        setFields( ( prev ) =>
        {
            const next = [ ...prev ];
            next[ index ] = { ...next[ index ], key: newKey };
            return next;
        } );
    }

    function handleRemoveField ( index: number )
    {
        setFields( ( prev ) => prev.filter( ( _, i ) => i !== index ) );
    }

    function handleAddField ()
    {
        if ( !newFieldKey.trim() )
        {
            toast.error( 'Masukkan nama field terlebih dahulu.' );
            return;
        }

        const cleanKey = newFieldKey.trim();
        if ( fields.some( ( f ) => f.key === cleanKey ) )
        {
            toast.error( `Field '${ cleanKey }' sudah ada.` );
            return;
        }

        setFields( ( prev ) => [
            ...prev,
            { key: cleanKey, fakerMethod: suggestFakerMethod( cleanKey ) },
        ] );
        setNewFieldKey( '' );
        toast.success( `Field '${ cleanKey }' berhasil ditambahkan.` );
    }

    function handleGenerateNestedFromSample ()
    {
        if ( !sampleJsonInput.trim() )
        {
            toast.error( 'Masukkan data JSON terlebih dahulu.' );
            return;
        }

        try
        {
            const parsed = JSON.parse( sampleJsonInput );
            const { fields: syncedFields, isArray, arrayCount: extractedCount, nestedPhpCode: generatedCode } = extractFieldsFromSample( parsed, arrayCounts );

            setFields( syncedFields );
            setIsArrayWrapper( isArray );
            setArrayCount( extractedCount );
            setNestedPhpCode( generatedCode );
            setPreviewTab( 'nested' );

            toast.success( `Berhasil mengekstrak ${ syncedFields.length } field ke tabel dan generate PHP Faker Nested Array!` );
        } catch ( err: unknown )
        {
            const msg = err instanceof Error ? err.message : 'Format JSON tidak valid';
            toast.error( `Gagal parsing JSON: ${ msg }` );
        }
    }

    function handleSyncFromSchemaJson ()
    {
        if ( !generatedSchemaJson.trim() )
        {
            toast.error( 'JSON Schema kosong.' );
            return;
        }

        try
        {
            const schema = JSON.parse( generatedSchemaJson );
            const formatted = JSON.stringify( schema, null, 2 );
            setSampleJsonInput( formatted );

            const extractedCounts: Record<string, number> = {};
            if ( schema.properties )
            {
                for ( const [ k, v ] of Object.entries( schema.properties as Record<string, any> ) )
                {
                    if ( v.type === 'array' || v.items )
                    {
                        const match = ( v.description || '' ).match( /Array of (\d+) items/i );
                        extractedCounts[ k ] = match ? parseInt( match[ 1 ], 10 ) : 48;
                    }
                }
            }
            if ( Object.keys( extractedCounts ).length > 0 )
            {
                setArrayCounts( extractedCounts );
            }

            const { fields: syncedFields, isArray, arrayCount: extractedCount, nestedPhpCode: code } = extractFieldsFromSample( schema, extractedCounts );
            if ( syncedFields.length > 0 )
            {
                setFields( syncedFields );
            }
            setIsArrayWrapper( isArray );
            setArrayCount( extractedCount );
            setNestedPhpCode( code );
            setPreviewTab( 'nested' );
            toast.success( `Berhasil sinkronkan field dari JSON Schema ke tabel dan preview!` );
        } catch
        {
            toast.error( 'Gagal parsing JSON Schema.' );
        }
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

    function handleResetFields ()
    {
        if ( generatedSchemaJson?.trim() )
        {
            try
            {
                const schema = JSON.parse( generatedSchemaJson );
                const { fields: syncedFields, isArray, arrayCount: extractedCount, nestedPhpCode: code } = extractFieldsFromSample( schema, {} );
                if ( syncedFields.length > 0 )
                {
                    setFields( syncedFields );
                }
                setIsArrayWrapper( isArray );
                setArrayCount( extractedCount );
                setNestedPhpCode( code );
                toast.success( 'Pemetaan field Faker berhasil di-reset sesuai Schema!' );
                return;
            } catch
            {
                // fallback
            }
        }

        setFields( [
            { key: 'name', fakerMethod: 'fake()->name()' },
            { key: 'email', fakerMethod: 'fake()->unique()->safeEmail()' },
            { key: 'phone', fakerMethod: 'fake()->phoneNumber()' },
            { key: 'address', fakerMethod: 'fake()->address()' },
            { key: 'bio', fakerMethod: 'fake()->paragraph()' },
            { key: 'age', fakerMethod: 'fake()->numberBetween(18, 30)' },
        ] );
        setArrayCounts( { data: 3 } );
        setArrayCount( 3 );
        toast.success( 'Pemetaan field Faker berhasil di-reset ke default!' );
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
            const rawCount = Object.values( arrayCounts )[ 0 ] ?? arrayCount ?? 3;
            const validCount = Math.min( 100, Math.max( 1, Number( rawCount ) || 3 ) );

            const payload = {
                schema_payload_id: schemaPayloadId || undefined,
                faker_definition_id: fakerDefinitionId || undefined,
                item_short_id: itemShortId || undefined,
                sub_path: subPath ? subPath.replace( /^\/+/, '' ) : undefined,
                http_method: ( httpMethod || 'GET' ).toUpperCase(),
                faker_fields: fields.map( ( f ) => ( {
                    key: f.key,
                    faker_method: f.fakerMethod,
                } ) ),
                response_schema: sampleOutput,
                mock_response: sampleOutput,
                item_count: validCount,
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
console.log(fieldMap)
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

 
            {/* Field Table */ }
            <div className="rounded-lg border bg-card overflow-hidden">
                <div className="p-2.5 px-3 bg-muted/40 border-b flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                        <CodeIcon className="h-4 w-4 text-primary" />
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                    Pemetaan Field &amp; Faker Expression ({ fields.length } field)
                                </span>
                                { validation.isValid ? (
                                    <Badge variant="outline" className="text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30 gap-1 font-medium py-0 h-5">
                                        <CheckCircle2Icon className="h-3 w-3 text-emerald-500" />
                                        Valid &amp; Siap Disimpan
                                    </Badge>
                                ) : (
                                    <Badge variant="outline" className="text-[10px] text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30 gap-1 font-medium py-0 h-5" title={ validation.errors.join( '\n' ) }>
                                        <AlertCircleIcon className="h-3 w-3 text-amber-500" />
                                        { validation.errors.length } Error Validasi
                                    </Badge>
                                ) }
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Pilih expression faker yang sesuai untuk tiap key
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={ handleResetFields }
                            className="h-7 text-xs border-muted-foreground/30 text-muted-foreground hover:text-foreground hover:bg-muted"
                        >
                            <RotateCcwIcon className="mr-1.5 h-3.5 w-3.5" />
                            Reset Fields
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            disabled={ isSavingDb || isAutoSaving }
                            onClick={ handleSaveToFakerDefinitions }
                            className="h-7 text-xs bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
                        >
                            { isSavingDb ? (
                                <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <SaveIcon className="mr-1.5 h-3.5 w-3.5" />
                            ) }
                            Simpan ke Database
                        </Button>
                    </div>
                </div>

                <div className="divide-y divide-border max-h-[320px] overflow-y-auto">
                    { fields.length === 0 ? (
                        <div className="p-6 text-center text-muted-foreground text-xs">
                            Belum ada field yang didefinisikan. Tambahkan field baru di bawah atau klik tombol Sync.
                        </div>
                    ) : (
                        <>
                            {/* 1. Root Level Fields */ }
                            { fields
                                .map( ( field, idx ) => ( { field, idx } ) )
                                .filter( ( item ) => !item.field.parentKey )
                                .map( ( { field, idx } ) => (
                                    <div key={ idx } className="p-2.5 px-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-muted/20 transition-colors">
                                        <div className="flex items-center gap-2 min-w-[160px] sm:w-[220px]">
                                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-muted text-muted-foreground uppercase font-semibold">
                                                Root
                                            </span>
                                            <div className="flex flex-col flex-1">
                                                <Input
                                                    value={ field.key }
                                                    onChange={ ( e ) => handleFieldNameChange( idx, e.target.value ) }
                                                    className={ `h-8 font-mono text-xs font-semibold ${
                                                        validation.fieldErrors[ idx ] ? 'border-destructive ring-1 ring-destructive/40' : ''
                                                    }` }
                                                    placeholder="nama_field"
                                                />
                                                { validation.fieldErrors[ idx ] && (
                                                    <span className="text-[10px] text-destructive font-sans mt-0.5">
                                                        { validation.fieldErrors[ idx ] }
                                                    </span>
                                                ) }
                                            </div>
                                            <span className="text-muted-foreground font-mono text-xs hidden sm:inline">&rarr;</span>
                                        </div>

                                        <div className="flex-1 min-w-[200px]">
                                            <Select
                                                value={ field.fakerMethod }
                                                onValueChange={ ( value ) => handleFieldChange( idx, value ) }
                                            >
                                                <SelectTrigger className="w-full h-8 px-2.5 font-mono text-xs">
                                                    <SelectValue placeholder="Pilih Faker Method..." />
                                                </SelectTrigger>
                                                <SelectContent className="max-h-[300px]">
                                                    { FAKER_METHOD_OPTIONS.map( ( grp ) => (
                                                        <SelectGroup key={ grp.group }>
                                                            <SelectLabel className="font-semibold text-xs text-primary">{ grp.group }</SelectLabel>
                                                            { grp.options.map( ( opt ) => (
                                                                <SelectItem key={ opt.value } value={ opt.value } className="font-mono text-xs">
                                                                    { opt.label }
                                                                </SelectItem>
                                                            ) ) }
                                                        </SelectGroup>
                                                    ) ) }
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0 justify-end">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                onClick={ () => handleRemoveField( idx ) }
                                                title="Hapus field"
                                            >
                                                <Trash2Icon className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                ) ) }

                            {/* 2. Grouped Nested / Array Child Fields */ }
                            { Object.entries(
                                fields
                                    .map( ( field, idx ) => ( { field, idx } ) )
                                    .filter( ( item ) => Boolean( item.field.parentKey ) )
                                    .reduce<Record<string, Array<{ field: FakerFieldRule; idx: number }>>>(
                                        ( acc, item ) =>
                                        {
                                            const pk = item.field.parentKey!;
                                            if ( !acc[ pk ] ) acc[ pk ] = [];
                                            acc[ pk ].push( item );
                                            return acc;
                                        },
                                        {}
                                    )
                            ).map( ( [ parentName, childItems ] ) => (
                                <div key={ parentName } className="p-3 bg-muted/15 border-t border-border">
                                    {/* Array Header Label & Max Data Input */ }
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2 bg-muted/40 p-2 rounded-md border border-border/70">
                                        <div className="flex items-center gap-2">
                                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/15 text-primary border border-primary/20">
                                                ARRAY [ ]
                                            </span>
                                            <span className="font-mono text-xs font-bold text-foreground">
                                                "{ parentName }":
                                            </span>
                                            <span className="text-[11px] text-muted-foreground hidden sm:inline">
                                                (Nested Items Generator)
                                            </span>
                                        </div>

                                        {/* Max Data Input Control */ }
                                        <div className="flex items-center gap-2">
                                            <label className="text-[11px] font-medium text-muted-foreground whitespace-nowrap flex items-center gap-1.5">
                                                <span>Max Data:</span>
                                                { isAutoSaving && (
                                                    <span className="text-[10px] text-emerald-500 font-mono animate-pulse flex items-center gap-0.5">
                                                        <RefreshCwIcon className="h-2.5 w-2.5 animate-spin" />
                                                        saving...
                                                    </span>
                                                ) }
                                            </label>
                                            <div className={ `flex items-center gap-1 bg-background rounded-md border px-1.5 py-0.5 shadow-xs ${
                                                validation.countErrors[ parentName ] ? 'border-destructive ring-1 ring-destructive/40' : 'border-border'
                                            }` }>
                                                <span className="text-[10px] font-mono text-muted-foreground">range(1,</span>
                                                <Input
                                                    type="number"
                                                    min={ 1 }
                                                    max={ 500 }
                                                    value={ arrayCounts[ parentName ] ?? 48 }
                                                    onChange={ ( e ) =>
                                                    {
                                                        const val = parseInt( e.target.value, 10 );
                                                        handleArrayCountChange( parentName, isNaN( val ) ? 1 : Math.max( 1, Math.min( 500, val ) ) );
                                                    } }
                                                    className="h-6 w-14 px-1 py-0 text-xs font-mono font-bold text-center border-none shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                                />
                                                <span className="text-[10px] font-mono text-muted-foreground">)</span>
                                            </div>
                                            <span className="text-[10px] text-muted-foreground font-mono">
                                                { childItems.length } props
                                            </span>
                                        </div>
                                    </div>

                                    {/* Children Container with ml-3 and square border */ }
                                    <div className="ml-3 p-2.5 space-y-2 rounded-md border border-border bg-card/80 shadow-xs">
                                        { childItems.map( ( { field, idx } ) => (
                                            <div
                                                key={ idx }
                                                className="p-2 rounded-md border border-border/70 bg-background/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:border-primary/40 transition-colors"
                                            >
                                                <div className="flex items-center gap-2 min-w-[160px] sm:w-[220px]">
                                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-primary/10 text-primary font-semibold">
                                                        { parentName }.
                                                    </span>
                                                    <div className="flex flex-col flex-1">
                                                        <Input
                                                            value={ field.key }
                                                            onChange={ ( e ) => handleFieldNameChange( idx, e.target.value ) }
                                                            className={ `h-7 font-mono text-xs font-semibold ${
                                                                validation.fieldErrors[ idx ] ? 'border-destructive ring-1 ring-destructive/40' : ''
                                                            }` }
                                                            placeholder="nama_field"
                                                        />
                                                        { validation.fieldErrors[ idx ] && (
                                                            <span className="text-[10px] text-destructive font-sans mt-0.5">
                                                                { validation.fieldErrors[ idx ] }
                                                            </span>
                                                        ) }
                                                    </div>
                                                    <span className="text-muted-foreground font-mono text-xs hidden sm:inline">&rarr;</span>
                                                </div>

                                                <div className="flex-1 min-w-[200px]">
                                                    <Select
                                                        value={ field.fakerMethod }
                                                        onValueChange={ ( value ) => handleFieldChange( idx, value ) }
                                                    >
                                                        <SelectTrigger className="w-full h-7 px-2.5 font-mono text-xs">
                                                            <SelectValue placeholder="Pilih Faker Method..." />
                                                        </SelectTrigger>
                                                        <SelectContent className="max-h-[300px]">
                                                            { FAKER_METHOD_OPTIONS.map( ( grp ) => (
                                                                <SelectGroup key={ grp.group }>
                                                                    <SelectLabel className="font-semibold text-xs text-primary">{ grp.group }</SelectLabel>
                                                                    { grp.options.map( ( opt ) => (
                                                                        <SelectItem key={ opt.value } value={ opt.value } className="font-mono text-xs">
                                                                            { opt.label }
                                                                        </SelectItem>
                                                                    ) ) }
                                                                </SelectGroup>
                                                            ) ) }
                                                        </SelectContent>
                                                    </Select>
                                                </div>

                                                <div className="flex items-center gap-1 shrink-0 justify-end">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                                        onClick={ () => handleRemoveField( idx ) }
                                                        title="Hapus field"
                                                    >
                                                        <Trash2Icon className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ) ) }
                                    </div>
                                </div>
                            ) ) }
                        </>
                    ) }
                </div>
                {/* Add new field row */ }
                <div className="p-2.5 px-3 bg-muted/20 border-t flex items-center gap-2">
                    <Input
                        value={ newFieldKey }
                        onChange={ ( e ) => setNewFieldKey( e.target.value ) }
                        onKeyDown={ ( e ) =>
                        {
                            if ( e.key === 'Enter' )
                            {
                                e.preventDefault();
                                handleAddField();
                            }
                        } }
                        placeholder="Tambah field baru (misal: bio, status, age)..."
                        className="h-8 text-xs flex-1"
                    />
                    <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={ handleAddField }
                        className="h-8 text-xs shrink-0"
                    >
                        <PlusIcon className="mr-1 h-3 w-3" />
                        Tambah Field
                    </Button>
                </div>
            </div>

            {/* Generated Code Previews: Nested PHP Faker Array vs Flat PHP Faker */ }
            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 border rounded-lg p-0.5 bg-muted/30">
                        <button
                            type="button"
                            onClick={ () => setPreviewTab( 'nested' ) }
                            className={ `px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${ previewTab === 'nested'
                                    ? 'bg-background shadow-xs text-foreground font-semibold'
                                    : 'text-muted-foreground hover:text-foreground'
                                }` }
                        >
                            <CodeIcon className="h-3.5 w-3.5 text-emerald-500" />
                            Nested PHP Faker Array (Struktur JSON)
                        </button>
                        <button
                            type="button"
                            onClick={ () => setPreviewTab( 'flat' ) }
                            className={ `px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${ previewTab === 'flat'
                                    ? 'bg-background shadow-xs text-foreground font-semibold'
                                    : 'text-muted-foreground hover:text-foreground'
                                }` }
                        >
                            <FileCode2Icon className="h-3.5 w-3.5 text-indigo-500" />
                            Flat Fields Array
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        { previewTab === 'nested' ? (
                            <CopyButton text={ nestedPhpCode || generatedFlatPhpCode } label="Salin Kode Nested PHP Faker" />
                        ) : (
                            <CopyButton text={ generatedFlatPhpCode } label="Salin Kode Flat PHP Faker" />
                        ) }
                        {/* <Button
                            type="button"
                            size="sm"
                            disabled={ isSavingDb }
                            onClick={ handleSaveToFakerDefinitions }
                            variant="outline"
                            className="h-7 text-xs border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 shadow-xs"
                        >
                            { isSavingDb ? (
                                <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <SaveIcon className="mr-1.5 h-3.5 w-3.5 text-indigo-500" />
                            ) }
                            Simpan ke Faker Definitions
                        </Button> */}
                        <Button
                            type="button"
                            size="sm"
                            disabled={ isTestingBackend }
                            onClick={ handleTestBackendGenerate }
                            variant="outline"
                            className="h-7 text-xs border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 shadow-xs"
                        >
                            { isTestingBackend ? (
                                <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <ServerIcon className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                            )}
                            Uji Generate dari Backend
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={ handleGenerateAndApply }
                            className="h-7 text-xs bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-600/90 hover:to-teal-600/90 text-white shadow-xs"
                        >
                            <SparklesIcon className="mr-1.5 h-3.5 w-3.5" />
                            Generate &amp; Terapkan ke Mock Payload
                        </Button>
                    </div>
                </div>

                { previewTab === 'nested' ? (
                    <pre className="bg-zinc-950 text-emerald-400 dark:bg-zinc-900 overflow-x-auto rounded-lg p-3 font-mono text-xs leading-relaxed border border-zinc-800 max-h-[220px]">
                        { nestedPhpCode || generatedFlatPhpCode }
                    </pre>
                ) : (
                    <pre className="bg-zinc-950 text-indigo-300 dark:bg-zinc-900 overflow-x-auto rounded-lg p-3 font-mono text-xs leading-relaxed border border-zinc-800 max-h-[220px]">
                            { generatedFlatPhpCode }
                    </pre>
                ) }
            </div>

            {/* Backend Generation Test Result Modal */}
            <Dialog open={ isBackendResultOpen } onOpenChange={ setIsBackendResultOpen }>
                <DialogContent className="flex flex-col min-w-5xl">
                    <DialogHeader>
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <ServerIcon className="h-4 w-4" />
                            </div>
                            <DialogTitle className="text-sm font-semibold">
                                Hasil Generate Mock dari Backend PHP
                            </DialogTitle>
                        </div>
                        <DialogDescription className="text-xs">
                            Hasil evaluasi dynamic mock generator service berbasis Faker &amp; PHP template dari backend.
                        </DialogDescription>
                    </DialogHeader>

                    { backendResult && (
                        <div className="flex flex-col gap-3 my-2 overflow-hidden flex-1">
                            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-muted/40 text-xs border">
                                <div className="flex items-center gap-2">
                                    <span className="text-muted-foreground font-medium">Strategi Generator:</span>
                                    <Badge variant="outline" className="text-[11px] font-mono border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5">
                                        { backendResult.source || 'faker_dynamic' }
                                    </Badge>
                                </div>
                                { backendResult.label && (
                                    <span className="text-muted-foreground text-[11px] truncate max-w-[200px]">
                                        Label: <span className="font-semibold text-foreground">{ backendResult.label }</span>
                                    </span>
                                ) }
                            </div>

                            <div className="flex flex-col gap-1.5 flex-1 min-h-0">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                        <FileJsonIcon className="h-3.5 w-3.5 text-primary" />
                                        Evaluated JSON Data
                                    </span>
                                    <CopyButton
                                        text={ JSON.stringify( backendResult.data, null, 2 ) }
                                        label="Salin JSON"
                                    />
                                </div>
                                <pre className="bg-zinc-950 text-emerald-400 dark:bg-zinc-900 overflow-auto rounded-lg p-3 font-mono text-xs leading-relaxed border border-zinc-800 flex-1 max-h-[350px]">
                                    { JSON.stringify( backendResult.data, null, 2 ) }
                                </pre>
                            </div>
                        </div>
                    ) }

                    <DialogFooter className="flex items-center justify-between sm:justify-between w-full gap-2 border-t pt-3 mt-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={ isTestingBackend }
                            onClick={ handleTestBackendGenerate }
                            className="text-xs h-8"
                        >
                            { isTestingBackend ? (
                                <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5" />
                            ) }
                            Re-generate
                        </Button>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={ () => setIsBackendResultOpen( false ) }
                                className="text-xs h-8"
                            >
                                Tutup
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={ () =>
                                {
                                    if ( backendResult?.data !== undefined )
                                    {
                                        onApplyMockJson( JSON.stringify( backendResult.data, null, 2 ) );
                                        setIsBackendResultOpen( false );
                                        toast.success( 'Mock data dari backend berhasil diterapkan ke Mock Payload!' );
                                    }
                                } }
                                className="text-xs h-8 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-600/90 hover:to-teal-600/90 text-white"
                            >
                                <SparklesIcon className="mr-1.5 h-3.5 w-3.5" />
                                Terapkan ke Mock Payload
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>


        </div>
    );
}
