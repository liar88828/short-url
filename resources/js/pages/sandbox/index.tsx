import { useState, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { dashboard, sandbox } from '@/routes';
import { logs as itemLogs } from '@/actions/App/Http/Controllers/ItemShortController';
import { store as storeSchemaPayload, toggleMock as toggleSchemaMock } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CopyButton } from '@/components/copy-button';
import { SandboxResponseInspector, type ResponseState } from '@/pages/sandbox/sandbox-response-inspector';
import { SandboxGenerateSchemaModal } from '@/pages/sandbox/sandbox-generate-schema-modal';
import { SandboxRequestTabs, type SandboxTabType } from '@/pages/sandbox/sandbox-request-tabs';
import { inferJsonSchema } from '@/lib/json-schema';
import { toast } from 'sonner';
import
{
    FlaskConicalIcon,
    SendIcon,
    PlayIcon,
    ClockIcon,
    ServerIcon,
    ShieldCheckIcon,
    AlertCircleIcon,
    CheckCircle2Icon,
    CodeIcon,
    LayersIcon,
    KeyIcon,
    RefreshCwIcon,
    HistoryIcon,
    SparklesIcon,
    FileCodeIcon,
    Settings2Icon,
    CheckIcon,
} from 'lucide-react';

type MasterUrl = {
    id: number;
    original_name: string;
    original_url: string;
};

type SchemaPayload = {
    id: number;
    item_short_id: number;
    sub_path: string;
    http_method: string;
    response_schema: Record<string, unknown> | null;
    mock_response: unknown | null;
    mock_faker?: unknown | null;
    mock_status_code: number;
    is_mock_enabled: boolean;
    use_faker?: boolean;
    label: string | null;
    notes: string | null;
    created_at?: string;
    updated_at?: string;
};

type ItemShort = {
    id: number;
    master_url_id: number;
    short_name: string;
    short_url: string;
    short_token: string;
    allow_method: string[] | null;
    allow_endpoints?: string[] | null;
    expired_at: string | null;
    master_url?: MasterUrl;
    schema_payloads?: SchemaPayload[];
};

type Props = {
    itemShorts: ItemShort[];
};

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

type ResponseState = {
    status: number;
    statusText: string;
    timeMs: number;
    headers: Record<string, string>;
    body: string;
    isJson: boolean;
} | null;

export default function Sandbox ( { itemShorts }: Props )
{
    const [ selectedItemId, setSelectedItemId ] = useState<string>(
        itemShorts.length > 0 ? itemShorts[ 0 ].id.toString() : ''
    );
    const [ method, setMethod ] = useState<HttpMethod>( 'GET' );
    const [ shortCode, setShortCode ] = useState<string>(
        itemShorts.length > 0 ? itemShorts[ 0 ].short_url : ''
    );
    const [ subPath, setSubPath ] = useState<string>( '' );
    const [ token, setToken ] = useState<string>(
        itemShorts.length > 0 ? itemShorts[ 0 ].short_token : ''
    );
    const [ requestBody, setRequestBody ] = useState<string>( '{\n  "message": "Hello from Sandbox!"\n}' );
    const [ activeTab, setActiveTab ] = useState<SandboxTabType>( 'headers' );
    const [ autoSaveSchema, setAutoSaveSchema ] = useState<boolean>( true );
    const [ savedSchemaInfo, setSavedSchemaInfo ] = useState<{ savedAt: Date } | null>( null );

    const [ loading, setLoading ] = useState<boolean>( false );
    const [ response, setResponse ] = useState<ResponseState>( null );

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const selectedItem = itemShorts.find( ( i ) => i.id.toString() === selectedItemId );

    const cleanSubPath = subPath.trim().replace( /^\/+/, '' );
    const requestUrlPath = `/${ shortCode }${ cleanSubPath ? `/${ cleanSubPath }` : '' }`;
    const fullRequestUrl = `${ origin }${ requestUrlPath }`;

    // Available endpoints computed from saved schema_payloads and allow_endpoints
    const availableEndpoints = useMemo( () =>
    {
        if ( !selectedItem ) return [];

        const list: Array<{
            id?: number;
            method: string;
            sub_path: string;
            label?: string | null;
            hasSchema?: boolean;
            is_mock_enabled?: boolean;
            use_faker?: boolean;
            mock_faker?: unknown;
            mock_response?: unknown;
            response_schema?: Record<string, unknown> | null;
        }> = [];

        // 1. From saved schema_payloads
        if ( selectedItem.schema_payloads && selectedItem.schema_payloads.length > 0 )
        {
            selectedItem.schema_payloads.forEach( ( sp ) =>
            {
                list.push( {
                    id: sp.id,
                    method: sp.http_method || 'GET',
                    sub_path: sp.sub_path || '',
                    label: sp.label,
                    hasSchema: Boolean( sp.response_schema ),
                    is_mock_enabled: Boolean( sp.is_mock_enabled ),
                    use_faker: Boolean( sp.use_faker ),
                    mock_faker: sp.mock_faker,
                    mock_response: sp.mock_response,
                    response_schema: sp.response_schema,
                } );
            } );
        }

        // 2. From allow_endpoints (if not already in schema_payloads)
        if ( selectedItem.allow_endpoints && selectedItem.allow_endpoints.length > 0 )
        {
            selectedItem.allow_endpoints.forEach( ( ep ) =>
            {
                const clean = ep.trim().replace( /^\/+/, '' );
                const alreadyExists = list.some( ( item ) => item.sub_path === clean );
                if ( !alreadyExists )
                {
                    list.push( {
                        method: 'GET',
                        sub_path: clean,
                        label: null,
                        hasSchema: false,
                        is_mock_enabled: false,
                    } );
                }
            } );
        }

        return list;
    }, [ selectedItem ] );

    const activeEndpointSchema = useMemo( () =>
    {
        if ( !selectedItem || !selectedItem.schema_payloads ) return null;
        const clean = cleanSubPath.split( '?' )[ 0 ].replace( /^\/+|\/+$/g, '' );
        const base = clean.replace( /^(fake\/|\/fake|fake$)|(\/fake$)/gi, '' );

        return (
            selectedItem.schema_payloads.find(
                ( sp ) =>
                    ( sp.sub_path === clean || sp.sub_path === base || ( sp.sub_path === '' && ( clean === '' || clean === 'fake' ) ) ) &&
                    sp.http_method.toUpperCase() === method.toUpperCase()
            ) ??
            selectedItem.schema_payloads.find(
                ( sp ) => sp.sub_path === clean || sp.sub_path === base || ( sp.sub_path === '' && ( clean === '' || clean === 'fake' ) )
            ) ??
            null
        );
    }, [ selectedItem, cleanSubPath, method ] );

    const selectedEndpointValue = useMemo( () =>
    {
        const clean = cleanSubPath.split( '?' )[ 0 ].replace( /^\/+|\/+$/g, '' );
        const foundIdx = availableEndpoints.findIndex(
            ( ep ) =>
                ep.sub_path.replace( /^\/+/, '' ) === clean &&
                ep.method.toUpperCase() === method.toUpperCase()
        );
        return foundIdx >= 0 ? String( foundIdx ) : undefined;
    }, [ availableEndpoints, cleanSubPath, method ] );

    const isFakeModeActive = useMemo( () =>
    {
        const hasFakeString =
            subPath.toLowerCase().includes( 'fake' ) ||
            subPath.toLowerCase().includes( 'mock' );

        if ( activeEndpointSchema )
        {
            return Boolean( activeEndpointSchema.is_mock_enabled ) || ( hasFakeString && Boolean( activeEndpointSchema.mock_response ) );
        }

        return hasFakeString;
    }, [ activeEndpointSchema, subPath ] );

    const handleSelectEndpoint = ( subPathVal: string, methodVal?: string ) =>
    {
        setSubPath( subPathVal );
        if ( methodVal && [ 'GET', 'POST', 'PUT', 'PATCH', 'DELETE' ].includes( methodVal.toUpperCase() ) )
        {
            setMethod( methodVal.toUpperCase() as HttpMethod );
        }
        toast.info( `Endpoint dipilih: ${ methodVal || method } /${ subPathVal || '(root)' }` );
    };

    const [ isTogglingMock, setIsTogglingMock ] = useState<boolean>( false );

    const handleToggleActiveMock = ( checked: boolean ) =>
    {
        if ( !activeEndpointSchema )
        {
            toast.error( 'Pilih atau simpan endpoint schema terlebih dahulu.' );
            return;
        }
        setIsTogglingMock( true );
        router.patch(
            toggleSchemaMock( activeEndpointSchema.id ).url,
            {
                is_mock_enabled: checked,
                use_faker: activeEndpointSchema.use_faker ?? false,
            } as never,
            {
                preserveScroll: true,
                onSuccess: () =>
                {
                    setIsTogglingMock( false );
                    toast.success(
                        checked
                            ? `Mock diaktifkan untuk /${ activeEndpointSchema.sub_path || '(root)' }`
                            : `Mock dinonaktifkan (Mode Real Server) untuk /${ activeEndpointSchema.sub_path || '(root)' }`
                    );
                },
                onError: () =>
                {
                    setIsTogglingMock( false );
                    toast.error( 'Gagal memperbarui status mock.' );
                },
            }
        );
    };

    const handleToggleActiveFaker = ( useFaker: boolean ) =>
    {
        if ( !activeEndpointSchema )
        {
            toast.error( 'Pilih atau simpan endpoint schema terlebih dahulu.' );
            return;
        }
        setIsTogglingMock( true );
        router.patch(
            toggleSchemaMock( activeEndpointSchema.id ).url,
            {
                is_mock_enabled: activeEndpointSchema.is_mock_enabled,
                use_faker: useFaker,
            } as never,
            {
                preserveScroll: true,
                onSuccess: () =>
                {
                    setIsTogglingMock( false );
                    toast.success(
                        useFaker
                            ? `Mode Faker Mock Generator aktif untuk /${ activeEndpointSchema.sub_path || '(root)' }`
                            : `Mode Static Mock Response aktif untuk /${ activeEndpointSchema.sub_path || '(root)' }`
                    );
                },
                onError: () =>
                {
                    setIsTogglingMock( false );
                    toast.error( 'Gagal memperbarui mode Faker generator.' );
                },
            }
        );
    };

    const curlCommand = `curl -X ${ method } "${ fullRequestUrl }" \\\n  -H "Authorization: Bearer ${ token }"${ [ 'POST', 'PUT', 'PATCH' ].includes( method ) && requestBody
        ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${ requestBody.replace( /'/g, "'\\''" ) }'`
        : ''
        }`;

    const handleSelectPreset = ( id: string ) =>
    {
        setSelectedItemId( id );
        const item = itemShorts.find( ( i ) => i.id.toString() === id );
        if ( item )
        {
            setShortCode( item.short_url );
            setToken( item.short_token );
            setSubPath( '' );
        }
    };

    const handleSendRequest = async () =>
    {
        if ( !shortCode )
        {
            alert( 'Silakan tentukan short code URL terlebih dahulu.' );
            return;
        }

        setLoading( true );
        setSavedSchemaInfo( null );
        const startTime = performance.now();

        try
        {
            const headers: Record<string, string> = {
                Accept: 'application/json',
            };

            if ( token )
            {
                headers[ 'Authorization' ] = `Bearer ${ token }`;
            }

            if ( [ 'POST', 'PUT', 'PATCH' ].includes( method ) )
            {
                headers[ 'Content-Type' ] = 'application/json';
            }

            const fetchOptions: RequestInit = {
                method,
                headers,
            };

            if ( [ 'POST', 'PUT', 'PATCH' ].includes( method ) && requestBody )
            {
                fetchOptions.body = requestBody;
            }

            const res = await fetch( requestUrlPath, fetchOptions );
            const endTime = performance.now();
            const timeMs = Math.round( endTime - startTime );

            const resHeaders: Record<string, string> = {};
            res.headers.forEach( ( val, key ) =>
            {
                resHeaders[ key ] = val;
            } );

            const text = await res.text();
            let isJson = false;
            let formattedBody = text;
            let parsedJson: unknown = null;

            try
            {
                parsedJson = JSON.parse( text );
                formattedBody = JSON.stringify( parsedJson, null, 2 );
                isJson = true;
            } catch
            {
                isJson = false;
            }

            setResponse( {
                status: res.status,
                statusText: res.statusText || ( res.ok ? 'OK' : 'Error' ),
                timeMs,
                headers: resHeaders,
                body: formattedBody,
                isJson,
            } );

            // Automatically save response schema to database if request succeeded and autoSaveSchema is enabled
            if ( res.status >= 200 && res.status < 300 && isJson && selectedItem && autoSaveSchema )
            {
                try
                {
                    const inferred = inferJsonSchema( parsedJson );

                    router.post(
                        storeSchemaPayload().url,
                        {
                            item_short_id: selectedItem.id,
                            sub_path: cleanSubPath,
                            http_method: method,
                            response_schema: inferred as any,
                            mock_response: parsedJson as any,
                            mock_status_code: res.status,
                            is_mock_enabled: false,
                            is_validated: true,
                            label: cleanSubPath ? `Endpoint /${ cleanSubPath }` : `Endpoint Root /${ shortCode }`,
                        },
                        {
                            preserveScroll: true,
                            preserveState: true,
                            onSuccess: () =>
                            {
                                setSavedSchemaInfo( { savedAt: new Date() } );
                                toast.success( 'Response Schema otomatis tersimpan ke database!', {
                                    description: `${ method } /${ cleanSubPath || '(root)' } tersimpan di tabel schema_payloads`,
                                } );
                            },
                        }
                    );
                } catch ( schemaErr )
                {
                    console.error( 'Failed to infer or auto-save schema:', schemaErr );
                }
            }
        } catch ( err: unknown )
        {
            const endTime = performance.now();
            const timeMs = Math.round( endTime - startTime );

            setResponse( {
                status: 0,
                statusText: 'Network / Client Error',
                timeMs,
                headers: {},
                body: err instanceof Error ? err.message : 'Unknown connection error',
                isJson: false,
            } );
        } finally
        {
            setLoading( false );
        }
    };

    const [ isSchemaModalOpen, setIsSchemaModalOpen ] = useState( false );

    const handleOpenGenerateSchema = () =>
    {
        if ( !response ) return;
        setIsSchemaModalOpen( true );
    };


    const getMethodColor = ( m: HttpMethod ) =>
    {
        switch ( m )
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
        }
    };

    return (
        <>
            <Head title="Sandbox API Tester" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                {/* Header */ }
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <div className="bg-primary/10 text-primary p-2.5 rounded-xl">
                            <FlaskConicalIcon className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">API Gateway Sandbox</h1>
                            <p className="text-muted-foreground mt-0.5 text-sm">
                                Simulasi pemanggilan endpoint gateway dari Sistem Magang ke Sistem Rahasia
                            </p>
                        </div>
                    </div>

                    {/* Quick Preset Selector & Log Button */ }
                    { itemShorts.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap">
                            <div className="flex items-center gap-2">
                                <Label htmlFor="preset-select" className="text-xs text-muted-foreground whitespace-nowrap">
                                    Pilih Short URL:
                                </Label>
                                <select
                                    id="preset-select"
                                    value={ selectedItemId }
                                    onChange={ ( e ) => handleSelectPreset( e.target.value ) }
                                    className="border-input bg-background ring-offset-background text-xs h-9 rounded-md border px-3 py-1 font-medium shadow-xs focus:outline-none focus:ring-2 focus:ring-primary"
                                >
                                    { itemShorts.map( ( item ) => (
                                        <option key={ item.id } value={ item.id.toString() }>
                                            /{ item.short_url } &mdash; { item.short_name }
                                        </option>
                                    ) ) }
                                </select>
                            </div>
                            { selectedItem && (
                                <Button variant="outline" size="sm" className="h-9 text-xs" asChild>
                                    <Link href={ itemLogs( selectedItem.id ).url }>
                                        <HistoryIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                                        Log / Riwayat
                                    </Link>
                                </Button>
                            ) }
                        </div>
                    ) }
                </div>

                {/* Target Mapping Info Banner */ }
                { selectedItem && selectedItem.master_url && (
                    <div className="rounded-xl border bg-muted/30 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 flex-wrap">
                            <ShieldCheckIcon className="text-primary h-4 w-4 shrink-0" />
                            <span>
                                Gateway <strong className="font-mono text-primary">/{ selectedItem.short_url }</strong> akan mem-proxy ke:{ ' ' }
                                <strong className="font-semibold text-foreground">{ selectedItem.master_url.original_name }</strong> (
                                <code className="text-muted-foreground">{ selectedItem.master_url.original_url }</code>)
                            </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <div className="flex items-center gap-1">
                                <span className="text-muted-foreground font-medium">Metode:</span>
                                { selectedItem.allow_method && selectedItem.allow_method.length > 0 ? (
                                    selectedItem.allow_method.map( ( m ) => (
                                        <Badge key={ m } variant="secondary" className="font-mono text-[10px] px-1.5 py-0">
                                            { m }
                                        </Badge>
                                    ) )
                                ) : (
                                    <Badge variant="secondary" className="font-mono text-[10px] px-1.5 py-0">
                                        ALL
                                    </Badge>
                                ) }
                            </div>
                            { selectedItem.expired_at && (
                                <Badge variant={ new Date( selectedItem.expired_at ) < new Date() ? 'destructive' : 'secondary' }>
                                    { new Date( selectedItem.expired_at ) < new Date() ? 'Status: Expired' : 'Status: Active' }
                                </Badge>
                            ) }
                            <Button variant="outline" size="sm" className="h-6 text-[11px] px-2" asChild>
                                <Link href={ itemLogs( selectedItem.id ).url }>
                                    <HistoryIcon className="mr-1 h-3 w-3 text-primary" />
                                    Buka Log Lengkap
                                </Link>
                            </Button>
                        </div>
                    </div>
                ) }

                {/* Request Builder & Response Grid */ }
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left Column: Request Configuration (7 cols) */ }
                    <div className="lg:col-span-7 flex flex-col gap-4">
                        <div className="rounded-xl border bg-card p-5 shadow-sm">
                            {/* URL & Method Bar */ }
                            <div className="flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Endpoint Gateway
                                    </Label>
                                    { isFakeModeActive ? (
                                        activeEndpointSchema?.use_faker || Boolean( activeEndpointSchema?.mock_faker ) ? (
                                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20" title="Gateway menyajikan mock dari Faker generator">
                                                <SparklesIcon className="h-3 w-3" />
                                                Mode: Mock Faker
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20" title="Gateway menyajikan mock dari static response body">
                                                <FileCodeIcon className="h-3 w-3" />
                                                Mode: Mock Response
                                            </span>
                                        )
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                            <ServerIcon className="h-3 w-3" />
                                            Mode: Real / Target Server
                                        </span>
                                    ) }
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <select
                                        value={ method }
                                        onChange={ ( e ) => setMethod( e.target.value as HttpMethod ) }
                                        className={ `font-semibold text-xs border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary ${ getMethodColor(
                                            method
                                        ) }` }
                                    >
                                        <option value="GET">GET</option>
                                        <option value="POST">POST</option>
                                        <option value="PUT">PUT</option>
                                        <option value="PATCH">PATCH</option>
                                        <option value="DELETE">DELETE</option>
                                    </select>

                                    {/* Path & Sub-path Input */ }
                                    <div className="flex-1 flex items-center border rounded-md bg-background px-3 py-1.5 text-sm shadow-xs">
                                        <span className="text-muted-foreground select-none font-mono text-xs">/</span>
                                        <input
                                            type="text"
                                            value={ shortCode }
                                            onChange={ ( e ) => setShortCode( e.target.value ) }
                                            placeholder="short_code"
                                            className="w-32 bg-transparent font-mono text-xs font-semibold text-primary focus:outline-none px-1"
                                            title="Short code"
                                        />
                                        <span className="text-muted-foreground select-none font-mono text-xs">/</span>
                                        <input
                                            type="text"
                                            value={ subPath }
                                            onChange={ ( e ) => setSubPath( e.target.value ) }
                                            placeholder="sub-path?query=1"
                                            className="flex-1 bg-transparent font-mono text-xs text-foreground focus:outline-none px-1"
                                            title="Sub-path atau query opsional"
                                        />
                                    </div>

                                    {/* Select Endpoint Dropdown */ }
                                    { availableEndpoints.length > 0 && (
                                        <Select
                                            value={ selectedEndpointValue }
                                            onValueChange={ ( val ) =>
                                            {
                                                if ( !val ) return;
                                                const idx = parseInt( val, 10 );
                                                const ep = availableEndpoints[ idx ];
                                                if ( ep )
                                                {
                                                    handleSelectEndpoint( ep.sub_path, ep.method );
                                                }
                                            } }
                                        >
                                            <SelectTrigger
                                                className="h-9 px-3 text-xs font-medium sm:w-auto w-full max-w-[280px] bg-background cursor-pointer hover:bg-muted/30 transition-colors shadow-xs"
                                                title="Pilih endpoint yang sudah terdaftar di schema / whitelist"
                                            >
                                                <SelectValue placeholder={ `Pilih Endpoint (${ availableEndpoints.length })...` } />
                                            </SelectTrigger>
                                            <SelectContent>
                                                { availableEndpoints.map( ( ep, idx ) =>
                                                {
                                                    const mockLabel = ep.is_mock_enabled
                                                        ? ( ep.use_faker || Boolean( ep.mock_faker ) ? '(Mock Faker)' : '(Mock Response)' )
                                                        : '';
                                                    return (
                                                        <SelectItem key={ `${ ep.method }-${ ep.sub_path }-${ idx }` } value={ String( idx ) } className="text-xs">
                                                            <div className="flex items-center gap-1.5 truncate">
                                                                <span className="font-semibold font-mono text-[11px]">[{ ep.method }]</span>
                                                                <span>/{ ep.sub_path || '(root)' }</span>
                                                                { mockLabel && (
                                                                    <span
                                                                        className={ `text-[10px] font-semibold px-1 rounded ${ ep.use_faker || Boolean( ep.mock_faker )
                                                                            ? 'text-purple-600 dark:text-purple-400 bg-purple-500/10'
                                                                            : 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10'
                                                                            }` }
                                                                    >
                                                                        { mockLabel }
                                                                    </span>
                                                                ) }
                                                                { ep.label && <span className="text-muted-foreground truncate">— { ep.label }</span> }
                                                            </div>
                                                        </SelectItem>
                                                    );
                                                } ) }
                                            </SelectContent>
                                        </Select>
                                    ) }


                                    {/* Send Button */ }
                                    <Button
                                        type="button"
                                        onClick={ handleSendRequest }
                                        disabled={ loading }
                                        className="sm:w-auto w-full font-semibold shadow-xs shrink-0"
                                    >
                                        { loading ? (
                                            <>
                                                <RefreshCwIcon className="mr-2 h-4 w-4 animate-spin" />
                                                Mengirim...
                                            </>
                                        ) : (
                                            <>
                                                <SendIcon className="mr-2 h-4 w-4" />
                                                Kirim
                                            </>
                                        ) }
                                    </Button>

                                </div>

                                {/* Quick Endpoint Badges/Pills & Mock Controls */ }
                                { availableEndpoints.length > 0 && (
                                    <div className="flex flex-col gap-2 pt-1">
                                        {/* Active Endpoint Mock & Use Faker Switches Toolbar */ }
                                        { activeEndpointSchema && (
                                            <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-lg border bg-muted/40 text-xs">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-foreground flex items-center gap-1.5">
                                                        <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-background border font-bold text-primary">
                                                            [{ activeEndpointSchema.http_method }] /{ activeEndpointSchema.sub_path || '(root)' }
                                                        </span>
                                                        <span className="text-muted-foreground text-[11px]">Mock Configuration:</span>
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-4">
                                                    {/* 1. Toggle Mock Switch */ }
                                                    <div className="flex items-center gap-2">
                                                        <Switch
                                                            id="sandbox-toggle-mock"
                                                            checked={ Boolean( activeEndpointSchema.is_mock_enabled ) }
                                                            disabled={ isTogglingMock }
                                                            onCheckedChange={ handleToggleActiveMock }
                                                        />
                                                        <label htmlFor="sandbox-toggle-mock" className="cursor-pointer select-none flex items-center gap-1 font-medium">
                                                            { activeEndpointSchema.is_mock_enabled ? (
                                                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                                                    <SparklesIcon className="h-3 w-3" />
                                                                    Mock Aktif
                                                                </span>
                                                            ) : (
                                                                <span className="text-muted-foreground flex items-center gap-1">
                                                                    <ServerIcon className="h-3 w-3" />
                                                                    Real Server
                                                                </span>
                                                            ) }
                                                        </label>
                                                    </div>

                                                    {/* 2. Toggle Use Faker Switch */ }
                                                    <div className="flex items-center gap-2 border-l pl-4 border-border">
                                                        <Switch
                                                            id="sandbox-toggle-faker"
                                                            checked={ Boolean( activeEndpointSchema.use_faker ) }
                                                            disabled={ isTogglingMock || !activeEndpointSchema.is_mock_enabled }
                                                            onCheckedChange={ handleToggleActiveFaker }
                                                        />
                                                        <label htmlFor="sandbox-toggle-faker" className="cursor-pointer select-none flex items-center gap-1 font-medium">
                                                            { activeEndpointSchema.use_faker ? (
                                                                <span className="text-purple-600 dark:text-purple-400 font-semibold flex items-center gap-1" title="Menggunakan Faker generator dinamis">
                                                                    <SparklesIcon className="h-3 w-3" />
                                                                    Use Faker
                                                                </span>
                                                            ) : (
                                                                <span className="text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-1" title="Menggunakan static mock response JSON">
                                                                    <FileCodeIcon className="h-3 w-3" />
                                                                    Mock Response
                                                                </span>
                                                            ) }
                                                        </label>
                                                    </div>
                                                </div>
                                            </div>
                                        ) }

                                        <div className="flex flex-wrap items-center gap-1.5">

                                            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                                                <LayersIcon className="h-3 w-3 text-primary" />
                                                Endpoint Tersimpan:
                                            </span>
                                            { availableEndpoints.map( ( ep, idx ) =>
                                            {
                                                const isCurrent = cleanSubPath === ep.sub_path.replace( /^\/+/, '' ) && method === ep.method;
                                                return (
                                                    <button
                                                        key={ `${ ep.method }-${ ep.sub_path }-${ idx }` }
                                                        type="button"
                                                        onClick={ () => handleSelectEndpoint( ep.sub_path, ep.method ) }
                                                        className={ `font-mono text-[11px] px-2 py-0.5 rounded-md border transition-all flex items-center gap-1.5 cursor-pointer ${ isCurrent
                                                            ? 'border-primary bg-primary/10 text-primary font-bold ring-1 ring-primary/40'
                                                            : 'border-border bg-background/80 hover:bg-muted text-muted-foreground hover:text-foreground'
                                                            }` }
                                                        title={ ep.label || `Pilih ${ ep.method } /${ ep.sub_path }` }
                                                    >
                                                        <span className="font-semibold text-[10px]">{ ep.method }</span>
                                                        <span>/{ ep.sub_path || '(root)' }</span>
                                                        { ep.is_mock_enabled ? (
                                                            ep.use_faker || Boolean( ep.mock_faker ) ? (
                                                                <span className="inline-flex items-center gap-0.5 px-1 rounded text-[9px] font-semibold bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/20" title="Mock Faker Generator">
                                                                    <SparklesIcon className="h-2.5 w-2.5" />
                                                                    Mock Faker
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-0.5 px-1 rounded text-[9px] font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20" title="Mock Response Body">
                                                                    <FileCodeIcon className="h-2.5 w-2.5" />
                                                                    Mock Response
                                                                </span>
                                                            )
                                                        ) : null }
                                                    </button>
                                                );
                                            } ) }
                                        </div>
                                    </div>
                                ) }

                                {/* Auto-save Schema Toggle & Feedback */ }
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 px-1 text-xs">
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="auto-save-schema"
                                            checked={ autoSaveSchema }
                                            onCheckedChange={ ( c ) => setAutoSaveSchema( Boolean( c ) ) }
                                        />
                                        <label
                                            htmlFor="auto-save-schema"
                                            className="text-xs text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-1.5 select-none"
                                        >
                                            <SparklesIcon className="h-3.5 w-3.5 text-primary" />
                                            Otomatis simpan <span className="font-semibold text-foreground">Response Schema</span> ke database saat request sukses (2xx)
                                        </label>
                                    </div>
                                    { savedSchemaInfo && (
                                        <span className="text-emerald-600 dark:text-emerald-400 font-mono text-[11px] flex items-center gap-1">
                                            <CheckCircle2Icon className="h-3.5 w-3.5" />
                                            Schema tersimpan ({ savedSchemaInfo.savedAt.toLocaleTimeString( 'id-ID' ) })
                                        </span>
                                    ) }
                                </div>
                            </div>

                            {/* Request Config Tabs (Headers, Body, cURL) */ }
                            <SandboxRequestTabs
                                activeTab={ activeTab }
                                setActiveTab={ setActiveTab }
                                method={ method }
                                token={ token }
                                setToken={ setToken }
                                selectedItem={ selectedItem }
                                requestBody={ requestBody }
                                setRequestBody={ setRequestBody }
                                curlCommand={ curlCommand }
                            />
                        </div>
                    </div>

                    {/* Right Column: Live Response Inspector (5 cols) */ }
                    <div className="lg:col-span-5 flex flex-col gap-4">
                        <SandboxResponseInspector
                            response={ response }
                            savedSchemaInfo={ savedSchemaInfo }
                            selectedItem={ selectedItem }
                            onOpenGenerateSchema={ handleOpenGenerateSchema }
                        />
                    </div>
                </div>
            </div>

            {/* Generate Schema & Mock Payload Modal */ }
            <SandboxGenerateSchemaModal
                open={ isSchemaModalOpen }
                onOpenChange={ setIsSchemaModalOpen }
                selectedItem={ selectedItem }
                method={ method }
                shortCode={ shortCode }
                cleanSubPath={ cleanSubPath }
                responseBody={ response?.body || '' }
                responseStatus={ response?.status || 200 }
            />
        </>
    );
}

Sandbox.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Sandbox', href: sandbox().url },
    ],
};
