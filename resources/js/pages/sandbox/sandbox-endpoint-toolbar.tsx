import React from 'react';
import { Switch } from '@/components/ui/switch';
import
{
    ServerIcon,
    SparklesIcon,
    FileCodeIcon,
    ZapIcon,
    LayersIcon,
    AlertCircleIcon,
} from 'lucide-react';
import { toast } from 'sonner';

import { useSandboxStore } from '@/stores/use-sandbox-store';
import { useToggleSchemaMock } from '@/hooks/use-toggle-schema-mock';

export type EndpointItem = {
    id?: number;
    method: string;
    sub_path: string;
    label?: string | null;
    hasSchema?: boolean;
    is_mock_enabled?: boolean;
    use_faker?: boolean;
    is_cache?: boolean;
    mock_faker?: unknown;
    mock_response?: unknown;
    response_schema?: Record<string, unknown> | null;
};

export type ActiveEndpointSchema = {
    id: number;
    http_method: string;
    sub_path: string;
    is_mock_enabled: boolean;
    use_faker?: boolean;
    is_cache?: boolean;
    faker_definition_id?: number | null;
} | null;

export const SandboxEndpointToolbar: React.FC = () =>
{
    const sandboxStore = useSandboxStore();

    const activeEndpointSchema = sandboxStore.getActiveEndpointSchema();
    const availableEndpoints = sandboxStore.getAvailableEndpoints();
    const cleanSubPath = sandboxStore.getCleanSubPath();
    const method = sandboxStore.method;
    const isTogglingMock = sandboxStore.isTogglingMock;

    const {
        handleToggleMock,
        handleToggleFaker,
        handleToggleCache,
    } = useToggleSchemaMock( {
        variant: 'sandbox',
        onStart: () => sandboxStore.setIsTogglingMock( true ),
        onFinish: () => sandboxStore.setIsTogglingMock( false ),
    } );

    const onSelectEndpoint = ( subPathVal: string, methodVal?: string ) =>
    {
        sandboxStore.selectEndpoint( subPathVal, methodVal );
        toast.info( `Endpoint dipilih: ${ methodVal || method } /${ subPathVal || '(root)' }` );
    };

    const onToggleMock = ( checked: boolean ) =>
    {
        if ( !activeEndpointSchema )
        {
            toast.error( 'Pilih atau simpan endpoint schema terlebih dahulu.' );
            return;
        }
        handleToggleMock( activeEndpointSchema as any, checked );
    };

    const onToggleFaker = ( isFaker: boolean ) =>
    {
        if ( !activeEndpointSchema )
        {
            toast.error( 'Pilih atau simpan endpoint schema terlebih dahulu.' );
            return;
        }
        handleToggleFaker( activeEndpointSchema as any, isFaker );
    };

    const onToggleCache = ( isCache: boolean ) =>
    {
        if ( !activeEndpointSchema )
        {
            toast.error( 'Pilih atau simpan endpoint schema terlebih dahulu.' );
            return;
        }
        handleToggleCache( activeEndpointSchema as any, isCache );
    };

    if ( availableEndpoints.length === 0 )
    {
        return null;
    }

    return (
        <div className="flex flex-col gap-2 pt-1">
            {/* Active Endpoint Mock, Use Faker & Is Cache Switches Toolbar */ }
            { activeEndpointSchema && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-lg border bg-muted/40 text-xs">
                    <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-background border font-bold text-primary">
                                [{ activeEndpointSchema.http_method }] /{ activeEndpointSchema.sub_path || '(root)' }
                            </span>
                            <span className="text-muted-foreground text-[11px]">Configuration:</span>
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        {/* 1. Toggle Mock Switch */ }
                        <div className="flex items-center gap-2">
                            <Switch
                                id="sandbox-toggle-mock"
                                checked={ Boolean( activeEndpointSchema.is_mock_enabled ) }
                                disabled={ isTogglingMock }
                                onCheckedChange={ onToggleMock }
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
                        { (() => {
                            const hasFakerDef = Boolean(
                                activeEndpointSchema.faker_definition_id ??
                                ( activeEndpointSchema as any ).faker_definition?.id ??
                                ( activeEndpointSchema as any ).fakerDefinition?.id
                            );
                            return (
                                <div className="flex items-center gap-2 border-l pl-4 border-border">
                                    <Switch
                                        id="sandbox-toggle-faker"
                                        checked={ Boolean( activeEndpointSchema.use_faker ) }
                                        disabled={ isTogglingMock || !activeEndpointSchema.is_mock_enabled }
                                        onCheckedChange={ ( checked ) =>
                                        {
                                            if ( checked && !hasFakerDef )
                                            {
                                                toast.error(
                                                    'Faker Definition belum ditemukan untuk endpoint ini.',
                                                    {
                                                        description: 'Buka tab "Faker Form" di dialog Schema dan klik "Simpan ke Faker Definitions" terlebih dahulu.',
                                                        duration: 6000,
                                                    }
                                                );
                                                return;
                                            }
                                            onToggleFaker( checked );
                                        } }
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
                                        { !hasFakerDef && (
                                            <span
                                                className="ml-1 inline-flex items-center gap-0.5 text-[9px] font-semibold text-amber-600 dark:text-amber-400"
                                                title="Faker Definition belum tersimpan untuk endpoint ini"
                                            >
                                                <AlertCircleIcon className="h-2.5 w-2.5" />
                                                No Def
                                            </span>
                                        ) }
                                    </label>
                                </div>
                            );
                        })() }

                        {/* 3. Toggle Cache Switch */ }
                        <div className="flex items-center gap-2 border-l pl-4 border-border">
                            <Switch
                                id="sandbox-toggle-cache"
                                checked={ Boolean( activeEndpointSchema.is_cache ) }
                                disabled={ isTogglingMock }
                                onCheckedChange={ onToggleCache }
                            />
                            <label htmlFor="sandbox-toggle-cache" className="cursor-pointer select-none flex items-center gap-1 font-medium">
                                { activeEndpointSchema.is_cache ? (
                                    <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1" title="Cache Response aktif untuk request GET">
                                        <ZapIcon className="h-3 w-3" />
                                        Is Cache
                                    </span>
                                ) : (
                                    <span className="text-muted-foreground flex items-center gap-1" title="Cache nonaktif (Request langsung)">
                                        <ZapIcon className="h-3 w-3 opacity-60" />
                                        No Cache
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
                            key={ `${ ep.method }-${ ep.sub_path }-${ ep.is_mock_enabled }-${ ep.use_faker }-${ ep.is_cache }-${ idx }` }
                            type="button"
                            onClick={ () => onSelectEndpoint( ep.sub_path, ep.method ) }
                            className={ `font-mono text-[11px] px-2 py-0.5 rounded-md border transition-all flex items-center gap-1.5 cursor-pointer ${ isCurrent
                                ? 'border-primary bg-primary/10 text-primary font-bold ring-1 ring-primary/40'
                                : 'border-border bg-background/80 hover:bg-muted text-muted-foreground hover:text-foreground'
                                }` }
                            title={ ep.label || `Pilih [${ ep.method }] /${ ep.sub_path }` }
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
                            { ep.is_cache ? (
                                <span className="inline-flex items-center gap-0.5 px-1 rounded text-[9px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20" title="Cache Aktif">
                                    <ZapIcon className="h-2.5 w-2.5" />
                                    Cache
                                </span>
                            ) : null }
                        </button>
                    );
                } ) }
            </div>
        </div>
    );
};
