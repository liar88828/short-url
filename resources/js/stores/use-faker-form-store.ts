import { create } from 'zustand';
import { toast } from 'sonner';
import
{
    type FakerFieldRule,
    suggestFakerMethod,
    extractAllLeafFields,
    extractFieldsFromSample,
    inferPhpFakerCode,
    generatePhpArrayCode,
} from '@/lib/faker-options';

export const DEFAULT_FAKER_SAMPLE_JSON = JSON.stringify(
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

export const DEFAULT_FAKER_FIELDS: FakerFieldRule[] = [
    { key: 'name', fakerMethod: 'fake()->name()' },
    { key: 'email', fakerMethod: 'fake()->unique()->safeEmail()' },
    { key: 'phone', fakerMethod: 'fake()->phoneNumber()' },
    { key: 'address', fakerMethod: 'fake()->address()' },
    { key: 'bio', fakerMethod: 'fake()->paragraph()' },
    { key: 'age', fakerMethod: 'fake()->numberBetween(18, 30)' },
];

export interface IndexedFakerField
{
    field: FakerFieldRule;
    idx: number;
}

export function computeFieldMap ( fields: FakerFieldRule[] ): Record<string, string>
{
    const map: Record<string, string> = {};
    for ( const f of fields )
    {
        map[ f.key ] = f.fakerMethod;
        if ( f.parentKey )
        {
            map[ `${ f.parentKey }.${ f.key }` ] = f.fakerMethod;
        }
    }
    return map;
}

export function computeGroupedFields ( fields: FakerFieldRule[] ):
    {
        rootFields: IndexedFakerField[];
        groupedNestedFields: Array<[ string, IndexedFakerField[] ]>;
    }
{
    const rootFields: IndexedFakerField[] = [];
    const groupedMap: Record<string, IndexedFakerField[]> = {};

    fields.forEach( ( field, idx ) =>
    {
        const item: IndexedFakerField = { field, idx };
        if ( !field.parentKey )
        {
            rootFields.push( item );
        } else
        {
            const pk = field.parentKey;
            if ( !groupedMap[ pk ] ) groupedMap[ pk ] = [];
            groupedMap[ pk ].push( item );
        }
    } );

    return {
        rootFields,
        groupedNestedFields: Object.entries( groupedMap ),
    };
}

export function computeNestedPhpCode ( sampleJson: string, fieldMap: Record<string, string>, arrayCounts: Record<string, number> ): string
{
    try
    {
        const parsed = JSON.parse( sampleJson );
        return inferPhpFakerCode( parsed, 0, fieldMap, arrayCounts );
    } catch
    {
        return '';
    }
}

export interface FakerFormValidationResult
{
    isValid: boolean;
    errors: string[];
    fieldErrors: Record<number, string>;
    countErrors: Record<string, string>;
}

export function computeValidation (
    fields: FakerFieldRule[],
    countsToCheck: Record<string, number>,
    sampleJsonInput: string
): FakerFormValidationResult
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

export interface FakerDefinitionRecord
{
    id?: number;
    item_short_id?: number;
    schema_payload_id?: number;
    sub_path?: string;
    http_method?: string;
    item_count?: number;
    is_array?: boolean | number;
    faker_fields?: Array<{
        key: string;
        faker_method?: string;
        fakerMethod?: string;
        parent_key?: string;
        parentKey?: string;
        is_array_item?: boolean;
        isArrayItem?: boolean;
        depth?: number;
    }>;
    php_code?: string;
    response_schema?: unknown;
    mock_response?: unknown;
}

export interface BackendTestResult
{
    success: boolean;
    source?: string;
    label?: string;
    data?: unknown;
    message?: string;
}

export interface FakerFormState
{
    fields: FakerFieldRule[];
    rootFields: IndexedFakerField[];
    groupedNestedFields: Array<[ string, IndexedFakerField[] ]>;
    isArrayWrapper: boolean;
    arrayCount: number;
    newFieldKey: string;
    arrayCounts: Record<string, number>;
    sampleJsonInput: string;
    nestedPhpCode: string;
    generatedFlatPhpCode: string;
    fieldMap: Record<string, string>;
    previewTab: 'nested' | 'flat';
    showSyncPanel: boolean;
    activeFakerDefId?: number;
    backendResult: BackendTestResult | null;
    validation: FakerFormValidationResult;

    // Getters / Computed
    getFieldMap: () => Record<string, string>;
    getFlatPhpCode: () => string;
    getRootFields: () => IndexedFakerField[];
    getGroupedNestedFields: () => Array<[ string, IndexedFakerField[] ]>;
    validateForm: ( countsToCheck?: Record<string, number> ) => FakerFormValidationResult;
    recomputeCodes: () => void;

    // Actions
    setFields: ( fields: FakerFieldRule[] | ( ( prev: FakerFieldRule[] ) => FakerFieldRule[] ) ) => void;
    setFieldMethod: ( index: number, fakerMethod: string ) => void;
    setFieldKey: ( index: number, key: string ) => void;
    removeField: ( index: number ) => void;
    addField: ( key?: string ) => boolean;
    setIsArrayWrapper: ( isArrayWrapper: boolean ) => void;
    setArrayCount: ( arrayCount: number ) => void;
    setNewFieldKey: ( newFieldKey: string ) => void;
    setArrayCounts: ( counts: Record<string, number> | ( ( prev: Record<string, number> ) => Record<string, number> ) ) => void;
    setArrayCountForParent: ( parentName: string, count: number ) => void;
    setSampleJsonInput: ( json: string ) => void;
    setNestedPhpCode: ( code: string ) => void;
    setPreviewTab: ( tab: 'nested' | 'flat' ) => void;
    setShowSyncPanel: ( show: boolean | ( ( prev: boolean ) => boolean ) ) => void;
    setActiveFakerDefId: ( id?: number ) => void;
    setBackendResult: ( result: BackendTestResult | null ) => void;
    initFromSchemaJson: ( schemaJson?: string ) => void;
    resetFields: ( generatedSchemaJson?: string ) => void;
    syncFromSampleJson: ( sampleJson?: string ) => boolean;
    applyFakerDefinition: ( def: FakerDefinitionRecord, generatedSchemaJson?: string ) => void;
    resetStore: () => void;
}

export const useFakerFormStore = create<FakerFormState>( ( set, get ) =>
{
    const initialFieldMap = computeFieldMap( DEFAULT_FAKER_FIELDS );
    const initialArrayCounts = { data: 48 };
    const initialFlatPhp = generatePhpArrayCode( DEFAULT_FAKER_FIELDS, initialArrayCounts );
    const initialNestedPhp = computeNestedPhpCode( DEFAULT_FAKER_SAMPLE_JSON, initialFieldMap, initialArrayCounts );
    const { rootFields: initialRoot, groupedNestedFields: initialGrouped } = computeGroupedFields( DEFAULT_FAKER_FIELDS );
    const initialValidation = computeValidation( DEFAULT_FAKER_FIELDS, initialArrayCounts, DEFAULT_FAKER_SAMPLE_JSON );

    function syncComputedState ( partialState: Partial<FakerFormState> ): Partial<FakerFormState>
    {
        const current = get();
        const nextFields = partialState.fields ?? current.fields ?? DEFAULT_FAKER_FIELDS;
        const nextCounts = partialState.arrayCounts ?? current.arrayCounts ?? initialArrayCounts;
        const nextSample = partialState.sampleJsonInput ?? current.sampleJsonInput ?? DEFAULT_FAKER_SAMPLE_JSON;

        const updatedMap = computeFieldMap( nextFields );
        const updatedFlat = generatePhpArrayCode( nextFields, nextCounts );
        const updatedNested = partialState.nestedPhpCode ?? computeNestedPhpCode( nextSample, updatedMap, nextCounts );
        const { rootFields, groupedNestedFields } = computeGroupedFields( nextFields );
        const validation = computeValidation( nextFields, nextCounts, nextSample );

        return {
            ...partialState,
            fieldMap: updatedMap,
            generatedFlatPhpCode: updatedFlat,
            nestedPhpCode: updatedNested,
            rootFields,
            groupedNestedFields,
            validation,
        };
    }

    return {
        fields: DEFAULT_FAKER_FIELDS,
        rootFields: initialRoot,
        groupedNestedFields: initialGrouped,
        isArrayWrapper: true,
        arrayCount: 3,
        newFieldKey: '',
        arrayCounts: initialArrayCounts,
        sampleJsonInput: DEFAULT_FAKER_SAMPLE_JSON,
        nestedPhpCode: initialNestedPhp,
        generatedFlatPhpCode: initialFlatPhp,
        fieldMap: initialFieldMap,
        previewTab: 'nested',
        activeFakerDefId: undefined,
        showSyncPanel: true,
        backendResult: null,
        validation: initialValidation,

        getFieldMap: () => get().fieldMap || computeFieldMap( get().fields ),
        getFlatPhpCode: () => get().generatedFlatPhpCode || generatePhpArrayCode( get().fields, get().arrayCounts ),
        getRootFields: () => get().rootFields || computeGroupedFields( get().fields ).rootFields,
        getGroupedNestedFields: () => get().groupedNestedFields || computeGroupedFields( get().fields ).groupedNestedFields,
        validateForm: ( countsToCheck ) => computeValidation( get().fields, countsToCheck || get().arrayCounts, get().sampleJsonInput ),
        recomputeCodes: () =>
        {
            const { fields, arrayCounts, sampleJsonInput } = get();
            const map = computeFieldMap( fields );
            const flat = generatePhpArrayCode( fields, arrayCounts );
            const nested = computeNestedPhpCode( sampleJsonInput, map, arrayCounts );
            const { rootFields, groupedNestedFields } = computeGroupedFields( fields );
            const validation = computeValidation( fields, arrayCounts, sampleJsonInput );
            set( {
                fieldMap: map,
                generatedFlatPhpCode: flat,
                nestedPhpCode: nested,
                rootFields,
                groupedNestedFields,
                validation,
            } );
        },

        setFields: ( fieldsOrUpdater ) =>
            set( ( state ) =>
            {
                const nextFields = typeof fieldsOrUpdater === 'function' ? fieldsOrUpdater( state.fields ) : fieldsOrUpdater;
                return syncComputedState( { fields: nextFields } );
            } ),

        setFieldMethod: ( index, fakerMethod ) =>
            set( ( state ) =>
            {
                const next = [ ...state.fields ];
                if ( next[ index ] )
                {
                    next[ index ] = { ...next[ index ], fakerMethod };
                }
                return syncComputedState( { fields: next } );
            } ),

        setFieldKey: ( index, key ) =>
            set( ( state ) =>
            {
                const next = [ ...state.fields ];
                if ( next[ index ] )
                {
                    next[ index ] = { ...next[ index ], key };
                }
                return syncComputedState( { fields: next } );
            } ),

        removeField: ( index ) =>
            set( ( state ) =>
            {
                const next = state.fields.filter( ( _, i ) => i !== index );
                return syncComputedState( { fields: next } );
            } ),

        addField: ( key ) =>
        {
            const targetKey = ( key !== undefined ? key : get().newFieldKey ).trim();
            if ( !targetKey )
            {
                toast.error( 'Masukkan nama field terlebih dahulu.' );
                return false;
            }

            const { fields } = get();
            if ( fields.some( ( f ) => f.key === targetKey ) )
            {
                toast.error( `Field '${ targetKey }' sudah ada.` );
                return false;
            }

            const nextFields = [
                ...fields,
                { key: targetKey, fakerMethod: suggestFakerMethod( targetKey ) },
            ];

            set( () => syncComputedState( {
                fields: nextFields,
                newFieldKey: '',
            } ) );

            toast.success( `Field '${ targetKey }' berhasil ditambahkan.` );
            return true;
        },

        setIsArrayWrapper: ( isArrayWrapper ) => set( { isArrayWrapper } ),
        setArrayCount: ( arrayCount ) => set( { arrayCount } ),
        setNewFieldKey: ( newFieldKey ) => set( { newFieldKey } ),

        setArrayCounts: ( countsOrUpdater ) =>
            set( ( state ) =>
            {
                const nextCounts = typeof countsOrUpdater === 'function' ? countsOrUpdater( state.arrayCounts ) : countsOrUpdater;
                return syncComputedState( { arrayCounts: nextCounts } );
            } ),

        setArrayCountForParent: ( parentName, count ) =>
            set( ( state ) =>
            {
                const nextCounts = {
                    ...state.arrayCounts,
                    [ parentName ]: isNaN( count ) ? 1 : Math.max( 1, Math.min( 500, count ) ),
                };
                return syncComputedState( { arrayCounts: nextCounts } );
            } ),

        setSampleJsonInput: ( sampleJsonInput ) =>
            set( () => syncComputedState( { sampleJsonInput } ) ),

        setNestedPhpCode: ( nestedPhpCode ) => set( { nestedPhpCode } ),
        setPreviewTab: ( previewTab ) => set( { previewTab } ),
        setShowSyncPanel: ( showOrUpdater ) =>
            set( ( state ) => ( {
                showSyncPanel: typeof showOrUpdater === 'function' ? showOrUpdater( state.showSyncPanel ) : showOrUpdater,
            } ) ),
        setActiveFakerDefId: ( activeFakerDefId ) => set( { activeFakerDefId } ),
        setBackendResult: ( backendResult ) => set( { backendResult } ),

        initFromSchemaJson: ( schemaJson ) =>
        {
            if ( !schemaJson?.trim() ) return;
            try
            {
                const parsed = JSON.parse( schemaJson );
                const formatted = JSON.stringify( parsed, null, 2 );

                // Extract leaf fields
                const extracted = extractAllLeafFields( parsed );

                // Extract counts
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

                const { isArray, arrayCount, nestedPhpCode } = extractFieldsFromSample( parsed, counts );

                const nextFields = extracted.length > 0 ? extracted : get().fields;
                const nextCounts = Object.keys( counts ).length > 0 ? counts : get().arrayCounts;

                set( () => syncComputedState( {
                    sampleJsonInput: formatted,
                    fields: nextFields,
                    arrayCounts: nextCounts,
                    isArrayWrapper: isArray,
                    arrayCount,
                    nestedPhpCode,
                } ) );
            } catch
            {
                // ignore
            }
        },

        resetFields: ( generatedSchemaJson ) =>
        {
            if ( generatedSchemaJson?.trim() )
            {
                try
                {
                    const schema = JSON.parse( generatedSchemaJson );
                    const { fields: syncedFields, isArray, arrayCount: extractedCount, nestedPhpCode: code } = extractFieldsFromSample( schema, {} );
                    set( () => syncComputedState( {
                        ...( syncedFields.length > 0 ? { fields: syncedFields } : {} ),
                        isArrayWrapper: isArray,
                        arrayCount: extractedCount,
                        nestedPhpCode: code,
                    } ) );
                    toast.success( 'Pemetaan field Faker berhasil di-reset sesuai Schema!' );
                    return;
                } catch
                {
                    // fallback
                }
            }

            set( () => syncComputedState( {
                fields: DEFAULT_FAKER_FIELDS,
                arrayCounts: { data: 3 },
                arrayCount: 3,
            } ) );
            toast.success( 'Pemetaan field Faker berhasil di-reset ke default!' );
        },

        syncFromSampleJson: ( customJson ) =>
        {
            const jsonToParse = ( customJson !== undefined ? customJson : get().sampleJsonInput ).trim();
            if ( !jsonToParse )
            {
                toast.error( 'Masukkan data JSON terlebih dahulu.' );
                return false;
            }

            try
            {
                const parsed = JSON.parse( jsonToParse );
                const { fields: syncedFields, isArray, arrayCount: extractedCount, nestedPhpCode: generatedCode } = extractFieldsFromSample( parsed, get().arrayCounts );

                set( () => syncComputedState( {
                    fields: syncedFields,
                    isArrayWrapper: isArray,
                    arrayCount: extractedCount,
                    nestedPhpCode: generatedCode,
                    previewTab: 'nested',
                } ) );

                toast.success( `Berhasil mengekstrak ${ syncedFields.length } field ke tabel dan generate PHP Faker Nested Array!` );
                return true;
            } catch ( err: unknown )
            {
                const msg = err instanceof Error ? err.message : 'Format JSON tidak valid';
                toast.error( `Gagal parsing JSON: ${ msg }` );
                return false;
            }
        },

        applyFakerDefinition: ( def, generatedSchemaJson ) =>
        {
            if ( !def ) return;
            if ( def.id ) get().setActiveFakerDefId( def.id );

            let nextArrayCount = get().arrayCount;
            let nextArrayCounts = { ...get().arrayCounts };
            if ( def.item_count !== undefined && def.item_count !== null )
            {
                const count = Number( def.item_count );
                nextArrayCount = count;
                for ( const key of Object.keys( nextArrayCounts ) )
                {
                    nextArrayCounts[ key ] = count;
                }
                if ( !nextArrayCounts.data ) nextArrayCounts.data = count;
            }

            let nextFields = get().fields;
            if ( def.faker_fields && Array.isArray( def.faker_fields ) && def.faker_fields.length > 0 )
            {
                const schemaLeafs = generatedSchemaJson?.trim() ? ( () =>
                {
                    try { return extractAllLeafFields( JSON.parse( generatedSchemaJson ) ); } catch { return []; }
                } )() : [];
                const schemaLeafMap = new Map( schemaLeafs.map( ( sl ) => [ sl.key, sl ] ) );

                nextFields = def.faker_fields.map( ( f: any ) =>
                {
                    const schemaMatch = schemaLeafMap.get( f.key );
                    return {
                        key: f.key,
                        fakerMethod: f.faker_method || f.fakerMethod || 'fake()->word()',
                        parentKey: f.parent_key || f.parentKey || schemaMatch?.parentKey || undefined,
                        isArrayItem: f.is_array_item || f.isArrayItem || Boolean( f.parent_key || f.parentKey || schemaMatch?.parentKey ),
                        depth: f.depth || schemaMatch?.depth || ( ( f.parent_key || f.parentKey || schemaMatch?.parentKey ) ? 1 : 0 ),
                    };
                } );
            }

            const nextIsArrayWrapper = def.is_array !== undefined && def.is_array !== null ? Boolean( def.is_array ) : get().isArrayWrapper;
            const nextPhpCode = def.php_code || get().nestedPhpCode;

            set( () => syncComputedState( {
                activeFakerDefId: def.id || get().activeFakerDefId,
                arrayCount: nextArrayCount,
                arrayCounts: nextArrayCounts,
                fields: nextFields,
                isArrayWrapper: nextIsArrayWrapper,
                nestedPhpCode: nextPhpCode,
            } ) );
        },

        resetStore: () =>
            set( () => syncComputedState( {
                fields: DEFAULT_FAKER_FIELDS,
                isArrayWrapper: true,
                arrayCount: 3,
                newFieldKey: '',
                arrayCounts: { data: 48 },
                sampleJsonInput: DEFAULT_FAKER_SAMPLE_JSON,
                previewTab: 'nested',
                showSyncPanel: true,
                activeFakerDefId: undefined,
                backendResult: null,
            } ) ),
    };
} );
