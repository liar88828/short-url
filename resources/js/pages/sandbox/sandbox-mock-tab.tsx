import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/copy-button';
import { router } from '@inertiajs/react';
import { store as storeFakerDefinition, generate as generateMockFromBackend } from '@/actions/App/Http/Controllers/FakerDefinitionController';
import { extractAllLeafFields, inferPhpFakerCode, generateNestedMockFromJson } from '@/lib/faker-options';
import { toast } from 'sonner';
import { DatabaseIcon, RefreshCwIcon, CheckCircle2Icon, PlayIcon, SparklesIcon, FileJsonIcon } from 'lucide-react';

interface SandboxMockTabProps
{
    mockResponseJson: string;
    setMockResponseJson: ( value: string ) => void;
    itemShortId?: number | string;
    schemaPayloadId?: number | string;
    subPath?: string;
    httpMethod?: string;
    label?: string;
    generatedSchemaJson?: string;
}

export const SandboxMockTab: React.FC<SandboxMockTabProps> = ( {
    mockResponseJson,
    setMockResponseJson,
    itemShortId,
    schemaPayloadId,
    subPath,
    httpMethod,
    label,
    generatedSchemaJson,
} ) =>
{
    const [ isSavingFaker, setIsSavingFaker ] = useState<boolean>( false );
    const [ savedSuccess, setSavedSuccess ] = useState<boolean>( false );
    const [ isCheckingMock, setIsCheckingMock ] = useState<boolean>( false );
    const [ testedMockResult, setTestedMockResult ] = useState<{
        json: string;
        source: string;
        label?: string | null;
        timestamp: string;
    } | null>( null );

    const handleFormatJson = () =>
    {
        try
        {
            setMockResponseJson(
                JSON.stringify( JSON.parse( mockResponseJson ), null, 2 )
            );
            toast.success( 'JSON Mock berhasil diformat.' );
        }
        catch
        {
            toast.error( 'JSON Mock tidak valid' );
        }
    };

    const handleCheckMockResponse = async () =>
    {
        setIsCheckingMock( true );

        try
        {
            let parsedMock: unknown = null;
            if ( mockResponseJson?.trim() )
            {
                try
                {
                    parsedMock = JSON.parse( mockResponseJson );
                } catch
                {
                    // invalid json
                }
            }

            let parsedSchema: unknown = null;
            if ( generatedSchemaJson?.trim() )
            {
                try
                {
                    parsedSchema = JSON.parse( generatedSchemaJson );
                } catch
                {
                    // invalid schema
                }
            }

            // Extract leaf fields from mock or schema
            const fields = extractAllLeafFields( parsedMock || parsedSchema || {} );
            const normalizedFields = fields.map( ( f ) => ( {
                key: f.key,
                faker_method: f.fakerMethod || 'fake()->word()',
            } ) );

            const isArray = Array.isArray( parsedMock ) || ( typeof parsedSchema === 'object' && parsedSchema !== null && ( parsedSchema as any ).type === 'array' );
            const itemCount = Array.isArray( parsedMock ) ? Math.max( parsedMock.length, 1 ) : 3;

            // Call Backend PHP Controller to generate dynamic Faker data
            const res = await fetch( generateMockFromBackend().url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': decodeURIComponent( document.cookie.match( /XSRF-TOKEN=([^;]+)/ )?.[ 1 ] || '' ),
                },
                body: JSON.stringify( {
                    item_short_id: itemShortId ? Number( itemShortId ) : null,
                    schema_payload_id: schemaPayloadId ? Number( schemaPayloadId ) : null,
                    sub_path: subPath || '',
                    http_method: httpMethod || 'GET',
                    faker_fields: normalizedFields,
                    response_schema: parsedSchema,
                    mock_response: parsedMock,
                    item_count: itemCount,
                    is_array: isArray,
                } ),
            } );

            if ( !res.ok )
            {
                throw new Error( `Server HTTP error: ${ res.status }` );
            }

            const json = await res.json();
            if ( json.success && json.data !== undefined )
            {
                const formatted = JSON.stringify( json.data, null, 2 );
                setTestedMockResult( {
                    json: formatted,
                    source: json.source || 'faker_engine',
                    label: json.label || null,
                    timestamp: new Date().toLocaleTimeString(),
                } );
                setMockResponseJson( formatted );
                toast.success( 'Mock Response berhasil digenerate oleh Laravel Faker PHP Backend!', {
                    description: `Sumber generator: ${ json.source }`,
                } );
                return;
            }

            // Client-side fallback if server response didn't contain data
            const fallbackMock = generateNestedMockFromJson( parsedSchema || parsedMock || {}, {}, Math.floor( Math.random() * 10 ) );
            const fallbackFormatted = JSON.stringify( fallbackMock, null, 2 );
            setTestedMockResult( {
                json: fallbackFormatted,
                source: 'client_fallback',
                timestamp: new Date().toLocaleTimeString(),
            } );
            setMockResponseJson( fallbackFormatted );
            toast.success( 'Mock Response berhasil digenerate!' );
        } catch ( err: unknown )
        {
            const msg = err instanceof Error ? err.message : 'Terjadi kesalahan';
            toast.error( `Gagal mengecek Mock Response: ${ msg }` );
        } finally
        {
            setIsCheckingMock( false );
        }
    };

    const handleSaveToFakerDefinitions = () =>
    {
        if ( !itemShortId )
        {
            toast.error( 'Item Short URL tidak ditemukan. Pastikan endpoint sudah dipilih.' );
            return;
        }

        let parsedMock: unknown = null;
        if ( mockResponseJson?.trim() )
        {
            try
            {
                parsedMock = JSON.parse( mockResponseJson );
            }
            catch
            {
                toast.error( 'Format JSON Mock tidak valid. Mohon perbaiki sintaks JSON.' );
                return;
            }
        }

        let parsedSchema: unknown = null;
        if ( generatedSchemaJson?.trim() )
        {
            try
            {
                parsedSchema = JSON.parse( generatedSchemaJson );
            }
            catch
            {
                // ignore
            }
        }

        // Extract leaf fields from mock or schema
        const fields = extractAllLeafFields( parsedMock || parsedSchema || {} );
        const normalizedFields = fields.map( ( f ) => ( {
            key: f.key,
            faker_method: f.fakerMethod || 'fake()->word()',
        } ) );

        if ( normalizedFields.length === 0 )
        {
            normalizedFields.push( { key: 'status', faker_method: "'success'" } );
        }

        const isArray = Array.isArray( parsedMock ) || ( typeof parsedSchema === 'object' && parsedSchema !== null && ( parsedSchema as any ).type === 'array' );
        const itemCount = Array.isArray( parsedMock ) ? Math.max( parsedMock.length, 1 ) : 3;
        const phpCode = inferPhpFakerCode( parsedMock || parsedSchema || {} );

        const cleanPath = subPath ? subPath.replace( /^\/+/, '' ) : '';
        const method = httpMethod ? httpMethod.toUpperCase() : 'GET';
        const finalLabel = label || ( cleanPath ? `Faker Definition for /${ cleanPath }` : `Faker Definition Root (${ method })` );

        setIsSavingFaker( true );
        router.post(
            storeFakerDefinition().url,
            {
                item_short_id: Number( itemShortId ),
                schema_payload_id: schemaPayloadId ? Number( schemaPayloadId ) : null,
                label: finalLabel,
                sub_path: cleanPath,
                http_method: method,
                faker_fields: normalizedFields,
                php_code: phpCode,
                sample_output: parsedMock,
                item_count: itemCount,
                is_array: isArray,
            },
            {
                preserveScroll: true,
                onSuccess: () =>
                {
                    setIsSavingFaker( false );
                    setSavedSuccess( true );
                    toast.success( 'Berhasil menyimpan ke Faker Definitions database!' );
                    setTimeout( () => setSavedSuccess( false ), 4000 );
                },
                onError: ( errors ) =>
                {
                    setIsSavingFaker( false );
                    toast.error( 'Gagal menyimpan ke Faker Definitions', {
                        description: Object.values( errors ).flat().join( ', ' ),
                    } );
                },
            }
        );
    };

    return (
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
                        onClick={ handleFormatJson }
                    >
                        Format JSON
                    </Button>
                    <CopyButton text={ mockResponseJson } label="Salin Mock" />
                </div>
            </div>
            <textarea
                id="mock-editor"
                rows={ 12 }
                value={ mockResponseJson }
                onChange={ ( e ) => setMockResponseJson( e.target.value ) }
                className="font-mono text-xs bg-zinc-950 text-zinc-200 dark:bg-zinc-900 border rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed"
                placeholder="{}"
            />
            <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                <p className="text-[11px] text-muted-foreground">
                    Data di atas akan langsung dikembalikan oleh Gateway kepada client jika fitur Mock Response diaktifkan.
                </p>

                <div className="flex items-center gap-2">
                    {/* Check / Test Mock Response Button */}
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={ handleCheckMockResponse }
                        disabled={ isCheckingMock }
                        className="h-7 text-xs font-semibold shadow-xs"
                        title="Generate data dummy baru untuk menguji respon mock faker"
                    >
                        { isCheckingMock ? (
                            <>
                                <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                Menguji Mock...
                            </>
                        ) : (
                            <>
                                <PlayIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                                Check Mock Response
                            </>
                        ) }
                    </Button>

                    {/* Button to save on faker_definitions */}
                    { itemShortId && (
                        <Button
                            type="button"
                            size="sm"
                            onClick={ handleSaveToFakerDefinitions }
                            disabled={ isSavingFaker }
                            className="h-7 text-xs bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-xs font-semibold"
                        >
                            { isSavingFaker ? (
                                <>
                                    <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                    Menyimpan...
                                </>
                            ) : savedSuccess ? (
                                <>
                                    <CheckCircle2Icon className="mr-1.5 h-3.5 w-3.5 text-emerald-200" />
                                    Tersimpan
                                </>
                            ) : (
                                <>
                                    <DatabaseIcon className="mr-1.5 h-3.5 w-3.5" />
                                    Simpan ke Faker Definitions
                                </>
                            ) }
                        </Button>
                    ) }
                </div>
            </div>

            {/* Hasil JSON Generator dari Database / PHP Backend */}
            { testedMockResult && (
                <div className="flex flex-col gap-2 p-3 rounded-lg border bg-zinc-950/95 dark:bg-zinc-900/95 border-emerald-500/30 mt-2 shadow-xs">
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-zinc-800">
                        <div className="flex items-center gap-2">
                            <div className="p-1 rounded bg-emerald-500/20 text-emerald-400">
                                <SparklesIcon className="h-3.5 w-3.5" />
                            </div>
                            <div>
                                <h5 className="text-xs font-semibold text-emerald-400">
                                    Hasil Generate JSON (Laravel PHP Faker):
                                </h5>
                                <p className="text-[10px] text-muted-foreground">
                                    Sumber: <code className="font-mono text-emerald-300 font-semibold">{ testedMockResult.source }</code>
                                    { testedMockResult.label && ` — ${ testedMockResult.label }` }
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] text-muted-foreground font-mono">
                                { testedMockResult.timestamp }
                            </span>
                            <CopyButton text={ testedMockResult.json } label="Salin Hasil JSON" />
                        </div>
                    </div>
                    <pre className="font-mono text-xs text-emerald-300 dark:text-emerald-400 overflow-x-auto max-h-[260px] leading-relaxed p-2 bg-black/40 rounded border border-zinc-800/80">
                        { testedMockResult.json }
                    </pre>
                </div>
            ) }
        </div>
    );
};
