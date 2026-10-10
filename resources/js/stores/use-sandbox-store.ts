import { create } from 'zustand';
import { ItemShort, SchemaPayload } from '@/types';
import type { SandboxTabType } from '@/pages/sandbox/sandbox-request-tabs';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type ResponseState = {
    status: number;
    statusText: string;
    timeMs: number;
    headers: Record<string, string>;
    body: string;
    isJson: boolean;
} | null;

export interface SandboxAvailableEndpoint
{
    id?: number;
    method: string;
    sub_path: string;
    label?: string | null;
    hasSchema?: boolean;
    is_mock_enabled?: boolean;
    use_faker?: boolean;
    is_cache?: boolean;
    faker_definition_id?: number | null;
    mock_faker?: unknown;
    mock_response?: unknown;
    response_schema?: Record<string, unknown> | null;
}

export interface SandboxState
{
    itemShorts: ItemShort[];
    selectedItemId: string;
    method: HttpMethod;
    shortCode: string;
    subPath: string;
    token: string;
    requestBody: string;
    activeTab: SandboxTabType;
    autoSaveSchema: boolean;
    savedSchemaInfo: { savedAt: Date } | null;
    loading: boolean;
    response: ResponseState;
    isTogglingMock: boolean;
    // isSchemaModalOpen: boolean;
    editingSchema: SchemaPayload | null;
    selectedItemOverride: ItemShort | null;
}

export interface SandboxActions
{
    setItemShorts: ( itemShorts: ItemShort[] ) => void;
    setSelectedItemId: ( id: string ) => void;
    setMethod: ( method: HttpMethod ) => void;
    setShortCode: ( code: string ) => void;
    setSubPath: ( subPath: string ) => void;
    setToken: ( token: string ) => void;
    setRequestBody: ( body: string ) => void;
    setActiveTab: ( tab: SandboxTabType ) => void;
    setAutoSaveSchema: ( autoSave: boolean ) => void;
    setSavedSchemaInfo: ( info: { savedAt: Date } | null ) => void;
    setLoading: ( loading: boolean ) => void;
    setResponse: ( response: ResponseState ) => void;
    setIsTogglingMock: ( toggling: boolean ) => void;
    // setIsSchemaModalOpen: (open: boolean) => void;
    setEditingSchema: ( schema: SchemaPayload | null ) => void;
    setSelectedItemOverride: ( item: ItemShort | null ) => void;
    // openSchemaModal: () => void;
    selectPreset: ( id: string ) => void;
    selectEndpoint: ( subPathVal: string, methodVal?: string ) => void;
    reset: () => void;

    // Computed / Getters
    getSelectedItem: () => ItemShort | undefined;
    getCleanSubPath: () => string;
    getRequestUrlPath: () => string;
    getFullRequestUrl: ( origin?: string ) => string;
    getAvailableEndpoints: () => SandboxAvailableEndpoint[];
    getActiveEndpointSchema: () => NonNullable<ItemShort[ 'schema_payloads' ]>[ number ] | null;
    getSelectedEndpointValue: () => string | undefined;
    getIsFakeModeActive: () => boolean;
    getCurlCommand: ( origin?: string ) => string;
}

const initialState: SandboxState = {
    itemShorts: [],
    selectedItemId: '',
    method: 'GET',
    shortCode: '',
    subPath: '',
    token: '',
    requestBody: '{\n  "message": "Hello from Sandbox!"\n}',
    activeTab: 'headers',
    autoSaveSchema: true,
    savedSchemaInfo: null,
    loading: false,
    response: null,
    isTogglingMock: false,
    // isSchemaModalOpen: false,
    editingSchema: null,
    selectedItemOverride: null,
};

export const useSandboxStore = create<SandboxState & SandboxActions>( ( set, get ) => ( {
    ...initialState,

    setItemShorts: ( itemShorts: ItemShort[] ) =>
    {
        const currentSelected = get().selectedItemId;
        const exists = itemShorts.some( ( i ) => i.id.toString() === currentSelected );
        if ( ( !currentSelected || !exists ) && itemShorts.length > 0 )
        {
            const first = itemShorts[ 0 ];
            set( {
                itemShorts,
                selectedItemId: first.id.toString(),
                shortCode: first.short_url,
                token: first.short_token,
                subPath: '',
            } );
            return;
        }
        set( { itemShorts } );
    },

    setSelectedItemId: ( selectedItemId ) => set( { selectedItemId } ),
    setMethod: ( method ) => set( { method } ),
    setShortCode: ( shortCode ) => set( { shortCode } ),
    setSubPath: ( subPath ) => set( { subPath } ),
    setToken: ( token ) => set( { token } ),
    setRequestBody: ( requestBody ) => set( { requestBody } ),
    setActiveTab: ( activeTab ) => set( { activeTab } ),
    setAutoSaveSchema: ( autoSaveSchema ) => set( { autoSaveSchema } ),
    setSavedSchemaInfo: ( savedSchemaInfo ) => set( { savedSchemaInfo } ),
    setLoading: ( loading ) => set( { loading } ),
    setResponse: ( response ) => set( { response } ),
    setIsTogglingMock: ( isTogglingMock ) => set( { isTogglingMock } ),
    // setIsSchemaModalOpen: (isSchemaModalOpen) => set({ isSchemaModalOpen }),
    setEditingSchema: ( editingSchema ) => set( { editingSchema } ),
    setSelectedItemOverride: ( selectedItemOverride ) => set( { selectedItemOverride } ),
    // openSchemaModal: () =>
    // {
    //     if ( get().response )
    //     {
    //         set( { isSchemaModalOpen: true } );
    //     }
    // },

    selectPreset: ( id: string ) =>
    {
        const item = get().itemShorts.find( ( i ) => i.id.toString() === id );
        if ( item )
        {
            set( {
                selectedItemId: id,
                shortCode: item.short_url,
                token: item.short_token,
                subPath: '',
            } );
        } else
        {
            set( { selectedItemId: id } );
        }
    },

    selectEndpoint: ( subPathVal: string, methodVal?: string ) =>
    {
        const updates: Partial<SandboxState> = { subPath: subPathVal };
        if (
            methodVal &&
            [ 'GET', 'POST', 'PUT', 'PATCH', 'DELETE' ].includes( methodVal.toUpperCase() )
        )
        {
            updates.method = methodVal.toUpperCase() as HttpMethod;
        }
        set( updates );
    },

    reset: () => set( initialState ),

    getSelectedItem: () =>
    {
        const { itemShorts, selectedItemId, selectedItemOverride } = get();
        return selectedItemOverride ?? itemShorts.find( ( i ) => i.id.toString() === selectedItemId );
    },

    getCleanSubPath: () =>
    {
        return get().subPath.trim().replace( /^\/+/, '' );
    },

    getRequestUrlPath: () =>
    {
        const { shortCode } = get();
        const cleanSubPath = get().getCleanSubPath();
        return `/${ shortCode }${ cleanSubPath ? `/${ cleanSubPath }` : '' }`;
    },

    getFullRequestUrl: ( origin?: string ) =>
    {
        const baseOrigin = origin ?? ( typeof window !== 'undefined' ? window.location.origin : '' );
        return `${ baseOrigin }${ get().getRequestUrlPath() }`;
    },

    getAvailableEndpoints: () =>
    {
        const selectedItem = get().getSelectedItem();
        if ( !selectedItem ) return [];

        const list: SandboxAvailableEndpoint[] = [];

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
                    is_cache: Boolean( sp.is_cache ),
                    faker_definition_id: sp.faker_definition_id ?? null,
                    mock_faker: sp.mock_faker,
                    mock_response: sp.mock_response,
                    response_schema: sp.response_schema as Record<string, unknown> | null,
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
    },

    getActiveEndpointSchema: () =>
    {
        const selectedItem = get().getSelectedItem();
        if ( !selectedItem || !selectedItem.schema_payloads ) return null;

        const cleanSubPath = get().getCleanSubPath();
        const { method } = get();
        const clean = cleanSubPath.split( '?' )[ 0 ].replace( /^\/+|\/+$/g, '' );
        const base = clean.replace( /^(fake\/|\/fake|fake$)|(\/fake$)/gi, '' );

        return (
            selectedItem.schema_payloads.find(
                ( sp ) =>
                    ( sp.sub_path === clean ||
                        sp.sub_path === base ||
                        ( sp.sub_path === '' && ( clean === '' || clean === 'fake' ) ) ) &&
                    sp.http_method.toUpperCase() === method.toUpperCase()
            ) ??
            selectedItem.schema_payloads.find(
                ( sp ) =>
                    sp.sub_path === clean ||
                    sp.sub_path === base ||
                    ( sp.sub_path === '' && ( clean === '' || clean === 'fake' ) )
            ) ??
            null
        );
    },

    getSelectedEndpointValue: () =>
    {
        const availableEndpoints = get().getAvailableEndpoints();
        const cleanSubPath = get().getCleanSubPath();
        const { method } = get();
        const clean = cleanSubPath.split( '?' )[ 0 ].replace( /^\/+|\/+$/g, '' );
        const foundIdx = availableEndpoints.findIndex(
            ( ep ) =>
                ep.sub_path.replace( /^\/+/, '' ) === clean &&
                ep.method.toUpperCase() === method.toUpperCase()
        );
        return foundIdx >= 0 ? String( foundIdx ) : undefined;
    },

    getIsFakeModeActive: () =>
    {
        const activeEndpointSchema = get().getActiveEndpointSchema();
        const { subPath } = get();
        const hasFakeString =
            subPath.toLowerCase().includes( 'fake' ) || subPath.toLowerCase().includes( 'mock' );

        if ( activeEndpointSchema )
        {
            return (
                Boolean( activeEndpointSchema.is_mock_enabled ) ||
                ( hasFakeString && Boolean( activeEndpointSchema.mock_response ) )
            );
        }

        return hasFakeString;
    },

    getCurlCommand: ( origin?: string ) =>
    {
        const { method, token, requestBody } = get();
        const fullRequestUrl = get().getFullRequestUrl( origin );
        return `curl -X ${ method } "${ fullRequestUrl }" \\\n  -H "Authorization: Bearer ${ token }"${ [ 'POST', 'PUT', 'PATCH' ].includes( method ) && requestBody
            ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${ requestBody.replace( /'/g, "'\\''" ) }'`
            : ''
            }`;
    },
} ) );
