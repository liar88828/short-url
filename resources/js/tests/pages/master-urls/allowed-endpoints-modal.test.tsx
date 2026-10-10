import type { ComponentProps } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AllowedEndpointsModal } from '@/pages/master-urls/allowed-endpoints-modal';
import type { ItemShort, SchemaPayload } from '@/types';

const routerPost = vi.fn();
const routerPatch = vi.fn();
const deleteSchemaPayload = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();

vi.mock( '@inertiajs/react', () => ( {
    router: {
        post: ( ...args: unknown[] ) => routerPost( ...args ),
        patch: ( ...args: unknown[] ) => routerPatch( ...args ),
    },
    Link: ( { href, children, ...rest }: { href: string; children: React.ReactNode } ) => (
        <a href={ href } { ...rest }>
            { children }
        </a>
    ),
} ) );

vi.mock( '@/actions/App/Http/Controllers/SchemaPayloadController', () => ( {
    store: () => ( { url: '/schemas' } ),
} ) );

vi.mock( '@/actions/App/Http/Controllers/ItemShortController', () => ( {
    updateAllowedEndpoints: ( id: number ) => ( { url: `/items/${ id }/allowed-endpoints` } ),
    schemas: ( id: number ) => ( { url: `/items/${ id }/schemas` } ),
} ) );

vi.mock( '@/hooks/use-schema-payload', () => ( {
    useSchemaPayload: () => ( { deleteSchemaPayload } ),
} ) );

vi.mock( 'sonner', () => ( {
    toast: {
        success: ( ...args: unknown[] ) => toastSuccess( ...args ),
        error: ( ...args: unknown[] ) => toastError( ...args ),
    },
} ) );

vi.mock( '@/components/copy-button', () => ( {
    CopyButton: ( { label }: { label: string } ) => <button type="button">{ label }</button>,
} ) );

// Native <select> stand-in so the custom Select can be driven with selectOptions.
vi.mock( '@/components/ui/select', () => ( {
    Select: ( {
        value,
        onValueChange,
        children,
    }: {
        value: string;
        onValueChange: ( v: string ) => void;
        children: React.ReactNode;
    } ) => (
        <select value={ value } onChange={ ( e ) => onValueChange( e.target.value ) }>
            { children }
        </select>
    ),
    SelectItem: ( { value, children }: { value: string; children: React.ReactNode } ) => (
        <option value={ value }>{ children }</option>
    ),
} ) );

type Props = ComponentProps<typeof AllowedEndpointsModal>;

type RequestOptions = {
    preserveScroll?: boolean;
    onSuccess?: () => void;
    onError?: ( errors: Record<string, string> ) => void;
};

function lastCall ( mock: ReturnType<typeof vi.fn> ):
    {
        url: string;
        data: Record<string, unknown>;
        options: RequestOptions;
    }
{
    const [ url, data, options ] = mock.mock.calls[ mock.mock.calls.length - 1 ];
    return { url, data, options };
}

const schemaUsers: SchemaPayload = {
    id: 1,
    item_short_id: 42,
    sub_path: 'users',
    http_method: 'GET',
    response_schema: { type: 'object', properties: { name: { type: 'string' } } },
    mock_response: { name: 'Budi' },
    mock_status_code: 200,
    mock_enabled: true,
    is_mock_enabled: true,
    validated_at: '2024-02-02T00:00:00Z',
    label: 'Users',
    notes: '',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
};

const schemaRoot: SchemaPayload = {
    ...schemaUsers,
    id: 2,
    sub_path: '',
    http_method: 'POST',
    response_schema: null,
    mock_response: null,
    is_mock_enabled: false,
    validated_at: null,
    label: '',
};

const baseItem: ItemShort = {
    id: 42,
    master_url_id: 1,
    short_name: 'Sistem Magang',
    short_url: 'magang',
    short_token: 'token',
    allow_method: null,
    allow_endpoints: null,
    expired_at: null,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    schema_payloads: [ schemaUsers, schemaRoot ],
};

const restrictedItem: ItemShort = { ...baseItem, allow_endpoints: [ 'users', 'reports' ] };

function renderModal ( props: Partial<Props> = {} )
{
    const onClose = vi.fn();
    const ui = ( p: Partial<Props> ) => <AllowedEndpointsModal item={ baseItem } open onClose={ onClose } { ...p } />;
    const { rerender, container } = render( ui( props ) );

    return { onClose, container, rerenderWith: ( p: Partial<Props> ) => rerender( ui( p ) ) };
}

async function openTab ( user: ReturnType<typeof userEvent.setup>, name: RegExp )
{
    await user.click( screen.getByRole( 'button', { name } ) );
}

// Add-tab labels have no htmlFor, so fields are picked by DOM order.
function addFields ()
{
    const [ subPath, label, schema, mock ] = screen.getAllByRole( 'textbox' ) as HTMLInputElement[];
    return { subPath, label, schema, mock };
}

function whitelistInput (): HTMLInputElement
{
    return screen.getByPlaceholderText( /contoh: master-program-studi, mahasiswa/ ) as HTMLInputElement;
}

describe( 'AllowedEndpointsModal', () =>
{
    beforeEach( () =>
    {
        routerPost.mockReset();
        routerPatch.mockReset();
        deleteSchemaPayload.mockReset();
        toastSuccess.mockReset();
        toastError.mockReset();
    } );

    afterEach( () =>
    {
        vi.restoreAllMocks();
    } );

    describe( 'rendering', () =>
    {
        it( 'renders nothing when item is null', () =>
        {
            const { container } = renderModal( { item: null } );

            expect( container ).toBeEmptyDOMElement();
            expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
        } );

        it( 'renders nothing when closed', () =>
        {
            renderModal( { open: false } );

            expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
        } );

        it( 'shows the header, gateway path and tab counters', () =>
        {
            renderModal( { item: restrictedItem } );

            expect( screen.getByRole( 'dialog' ) ).toBeInTheDocument();
            expect( screen.getByText( 'Allowed Endpoints & Response Schema Database' ) ).toBeInTheDocument();
            expect( screen.getByText( '/magang' ) ).toBeInTheDocument();
            expect( screen.getByRole( 'button', { name: /1\. Daftar Endpoint Schema \(2\)/ } ) ).toBeInTheDocument();
            expect( screen.getByRole( 'button', { name: /3\. Whitelist Sub-Paths \(2\)/ } ) ).toBeInTheDocument();
        } );

        it( 'links to the full schema page', () =>
        {
            renderModal();

            expect( screen.getByRole( 'link', { name: /Buka Halaman Penuh Schema & Mocks/ } ) ).toHaveAttribute(
                'href',
                '/items/42/schemas',
            );
        } );

        it( 'calls onClose from the Tutup button', async () =>
        {
            const user = userEvent.setup();
            const { onClose } = renderModal();

            await user.click( screen.getByRole( 'button', { name: 'Tutup' } ) );

            expect( onClose ).toHaveBeenCalledTimes( 1 );
        } );

        it( 'calls onClose on Escape', async () =>
        {
            const user = userEvent.setup();
            const { onClose } = renderModal();

            await user.keyboard( '{Escape}' );

            expect( onClose ).toHaveBeenCalledTimes( 1 );
        } );

        it( 'resets tab and state when the item changes', async () =>
        {
            const user = userEvent.setup();
            const { rerenderWith } = renderModal( { item: restrictedItem } );

            await openTab( user, /3\. Whitelist Sub-Paths/ );
            expect( screen.getByText( '/reports' ) ).toBeInTheDocument();

            rerenderWith( { item: { ...baseItem, id: 43, short_url: 'other', allow_endpoints: [ 'x' ], schema_payloads: [] } } );

            expect( screen.getByText( '/other' ) ).toBeInTheDocument();
            expect( screen.getByText( 'Belum Ada Endpoint Schema di Database' ) ).toBeInTheDocument();
            expect( screen.getByRole( 'button', { name: /3\. Whitelist Sub-Paths \(1\)/ } ) ).toBeInTheDocument();
        } );
    } );

    describe( 'tab 1: registered schemas', () =>
    {
        it( 'lists every registered schema with its method, path and label', () =>
        {
            renderModal();

            expect( screen.getByText( 'GET' ) ).toBeInTheDocument();
            expect( screen.getByText( 'POST' ) ).toBeInTheDocument();
            expect( screen.getByText( '/users' ) ).toBeInTheDocument();
            expect( screen.getByText( '/(root)' ) ).toBeInTheDocument();
            expect( screen.getByText( 'Users' ) ).toBeInTheDocument();
        } );

        it( 'shows preview, "No Schema" and "Mock ON" badges per row', () =>
        {
            renderModal();

            expect( screen.getAllByRole( 'button', { name: /Preview Schema/ } ) ).toHaveLength( 1 );
            expect( screen.getAllByText( 'No Schema' ) ).toHaveLength( 1 );
            expect( screen.getAllByText( 'Mock ON' ) ).toHaveLength( 1 );
        } );

        it( 'shows the empty state and jumps to the add tab from its button', async () =>
        {
            const user = userEvent.setup();
            renderModal( { item: { ...baseItem, schema_payloads: [] } } );

            expect( screen.getByText( 'Belum Ada Endpoint Schema di Database' ) ).toBeInTheDocument();

            await user.click( screen.getByRole( 'button', { name: /Buat Endpoint Schema Pertama/ } ) );

            expect( screen.getByPlaceholderText( /Endpoint Data Program Studi Kampus/ ) ).toBeInTheDocument();
        } );

        it( 'treats a missing schema_payloads as empty', () =>
        {
            renderModal( { item: { ...baseItem, schema_payloads: undefined } } );

            expect( screen.getByText( 'Belum Ada Endpoint Schema di Database' ) ).toBeInTheDocument();
        } );

        it( 'jumps to the add tab from Tambah Baru', async () =>
        {
            const user = userEvent.setup();
            renderModal();

            await user.click( screen.getByRole( 'button', { name: /Tambah Baru/ } ) );

            expect( screen.getByPlaceholderText( /Endpoint Data Program Studi Kampus/ ) ).toBeInTheDocument();
        } );

        it( 'deletes a schema by id', async () =>
        {
            const user = userEvent.setup();
            renderModal();

            await user.click( screen.getAllByTitle( 'Hapus endpoint schema dari database' )[ 0 ] );

            expect( deleteSchemaPayload ).toHaveBeenCalledWith( 1 );
        } );
    } );

    describe( 'schema preview', () =>
    {
        it( 'opens the preview with schema and mock JSON', async () =>
        {
            const user = userEvent.setup();
            renderModal();

            await user.click( screen.getByRole( 'button', { name: /Preview Schema/ } ) );

            expect( screen.getByText( 'Response Schema: /users (GET)' ) ).toBeInTheDocument();
            expect( screen.getByText( /"type": "string"/ ) ).toBeInTheDocument();
            expect( screen.getByText( /"name": "Budi"/ ) ).toBeInTheDocument();
            expect( screen.getByRole( 'button', { name: 'Salin Schema' } ) ).toBeInTheDocument();
            expect( screen.getByRole( 'button', { name: 'Salin Mock JSON' } ) ).toBeInTheDocument();
            expect( screen.getByRole( 'link', { name: /Buka di Halaman Kelola Schema & Mocks/ } ) ).toHaveAttribute(
                'href',
                '/items/42/schemas',
            );
        } );

        it( 'closes the preview with Tutup', async () =>
        {
            const user = userEvent.setup();
            const { onClose } = renderModal();

            await user.click( screen.getByRole( 'button', { name: /Preview Schema/ } ) );
            await user.click( screen.getByRole( 'button', { name: 'Tutup' } ) );

            await waitFor( () => expect( screen.queryByText( 'Response Schema: /users (GET)' ) ).not.toBeInTheDocument() );
            expect( onClose ).not.toHaveBeenCalled();
        } );
    } );

    describe( 'tab 2: add endpoint', () =>
    {
        async function openAddTab ()
        {
            const user = userEvent.setup();
            renderModal();
            await openTab( user, /2\. Tambah Endpoint/ );
            return user;
        }

        it( 'starts with empty defaults', async () =>
        {
            await openAddTab();

            const { subPath, label, schema, mock } = addFields();
            expect( subPath ).toHaveValue( '' );
            expect( label ).toHaveValue( '' );
            expect( schema ).toHaveValue( '' );
            expect( mock ).toHaveValue( '' );
            expect( screen.getByRole( 'combobox' ) ).toHaveValue( 'GET' );
            expect( screen.getByRole( 'checkbox', { name: /Aktifkan Mock Gateway/ } ) ).not.toBeChecked();
        } );

        describe( 'infer from sample', () =>
        {
            it( 'fills schema and mock from a pasted sample', async () =>
            {
                const user = await openAddTab();
                vi.spyOn( window, 'prompt' ).mockReturnValue( '{"age": 30}' );

                await user.click( screen.getByRole( 'button', { name: /Infer dari Sample JSON/ } ) );

                const { schema, mock } = addFields();
                expect( JSON.parse( schema.value ).properties.age ).toBeDefined();
                expect( () => JSON.parse( mock.value ) ).not.toThrow();
                expect( toastSuccess ).toHaveBeenCalledWith( 'JSON Schema & Fake Mock data berhasil digenerate!' );
            } );

            it( 'reports an error for an invalid sample', async () =>
            {
                const user = await openAddTab();
                vi.spyOn( window, 'prompt' ).mockReturnValue( 'nope' );

                await user.click( screen.getByRole( 'button', { name: /Infer dari Sample JSON/ } ) );

                expect( toastError ).toHaveBeenCalledWith( 'Sample JSON tidak valid.' );
                expect( addFields().schema ).toHaveValue( '' );
            } );

            it( 'does nothing when the prompt is cancelled', async () =>
            {
                const user = await openAddTab();
                vi.spyOn( window, 'prompt' ).mockReturnValue( null );

                await user.click( screen.getByRole( 'button', { name: /Infer dari Sample JSON/ } ) );

                expect( toastError ).not.toHaveBeenCalled();
                expect( toastSuccess ).not.toHaveBeenCalled();
            } );
        } );

        describe( 'fake data generation', () =>
        {
            it( 'asks for a schema first when the schema is empty', async () =>
            {
                const user = await openAddTab();

                await user.click( screen.getByRole( 'button', { name: '3 item' } ) );

                expect( toastError ).toHaveBeenCalledWith( 'Silakan masukkan atau generate JSON Schema terlebih dahulu.' );
            } );

            it( 'reports an error for an invalid schema', async () =>
            {
                const user = await openAddTab();
                fireEvent.change( addFields().schema, { target: { value: '{bad' } } );

                await user.click( screen.getByRole( 'button', { name: '3 item' } ) );

                expect( toastError ).toHaveBeenCalledWith( 'JSON Schema tidak valid. Periksa format JSON Schema.' );
            } );

            it( 'generates mock data with the clicked item count', async () =>
            {
                const user = await openAddTab();
                fireEvent.change( addFields().schema, {
                    target: { value: '{"type":"array","items":{"type":"string"}}' },
                } );

                await user.click( screen.getByRole( 'button', { name: '5 item' } ) );

                expect( () => JSON.parse( addFields().mock.value ) ).not.toThrow();
                expect( toastSuccess ).toHaveBeenCalledWith( 'Berhasil generate 5 mock data fake!' );
            } );
        } );

        describe( 'saving', () =>
        {
            it( 'posts the form data', async () =>
            {
                const user = await openAddTab();

                await user.selectOptions( screen.getByRole( 'combobox' ), 'PUT' );
                const { subPath, label, schema, mock } = addFields();
                fireEvent.change( subPath, { target: { value: 'users/list' } } );
                fireEvent.change( label, { target: { value: 'List Users' } } );
                fireEvent.change( schema, { target: { value: '{"type":"array"}' } } );
                fireEvent.change( mock, { target: { value: '[1,2]' } } );
                await user.click( screen.getByRole( 'checkbox', { name: /Aktifkan Mock Gateway/ } ) );

                await user.click( screen.getByRole( 'button', { name: /Simpan Endpoint & Schema ke Database/ } ) );

                expect( routerPost ).toHaveBeenCalledTimes( 1 );
                const { url, data, options } = lastCall( routerPost );
                expect( url ).toBe( '/schemas' );
                expect( data ).toEqual( {
                    item_short_id: 42,
                    sub_path: 'users/list',
                    http_method: 'PUT',
                    response_schema: { type: 'array' },
                    mock_response: [ 1, 2 ],
                    mock_status_code: 200,
                    is_mock_enabled: true,
                    is_validated: true,
                    label: 'List Users',
                } );
                expect( options.preserveScroll ).toBe( true );
            } );

            it( 'sends null for empty schema, mock and label', async () =>
            {
                const user = await openAddTab();

                await user.click( screen.getByRole( 'button', { name: /Simpan Endpoint & Schema ke Database/ } ) );

                const { data } = lastCall( routerPost );
                expect( data.response_schema ).toBeNull();
                expect( data.mock_response ).toBeNull();
                expect( data.label ).toBeNull();
                expect( data.is_mock_enabled ).toBe( false );
            } );

            it( 'does not post when the schema JSON is invalid', async () =>
            {
                const user = await openAddTab();
                fireEvent.change( addFields().schema, { target: { value: '{oops' } } );

                await user.click( screen.getByRole( 'button', { name: /Simpan Endpoint & Schema ke Database/ } ) );

                expect( routerPost ).not.toHaveBeenCalled();
                expect( toastError ).toHaveBeenCalledWith( 'JSON Schema tidak valid. Mohon periksa sintaks JSON.' );
            } );

            it( 'does not post when the mock JSON is invalid', async () =>
            {
                const user = await openAddTab();
                fireEvent.change( addFields().mock, { target: { value: 'plain text' } } );

                await user.click( screen.getByRole( 'button', { name: /Simpan Endpoint & Schema ke Database/ } ) );

                expect( routerPost ).not.toHaveBeenCalled();
                expect( toastError ).toHaveBeenCalledWith( 'Mock Response JSON tidak valid. Mohon periksa sintaks JSON.' );
            } );

            it( 'shows the saving state while the request runs', async () =>
            {
                const user = await openAddTab();

                await user.click( screen.getByRole( 'button', { name: /Simpan Endpoint & Schema ke Database/ } ) );

                expect( screen.getByRole( 'button', { name: /Menyimpan/ } ) ).toBeDisabled();
            } );

            it( 'resets the form and returns to the list tab on success', async () =>
            {
                const user = await openAddTab();
                fireEvent.change( addFields().subPath, { target: { value: 'users' } } );

                await user.click( screen.getByRole( 'button', { name: /Simpan Endpoint & Schema ke Database/ } ) );
                act( () => lastCall( routerPost ).options.onSuccess?.() );

                expect( toastSuccess ).toHaveBeenCalledWith( 'Endpoint & Response Schema berhasil disimpan ke database!' );
                expect( screen.getByText( /Tersimpan di tabel database/ ) ).toBeInTheDocument();

                await openTab( user, /2\. Tambah Endpoint/ );
                expect( addFields().subPath ).toHaveValue( '' );
            } );

            it( 'shows the first validation error and re-enables saving on failure', async () =>
            {
                const user = await openAddTab();

                await user.click( screen.getByRole( 'button', { name: /Simpan Endpoint & Schema ke Database/ } ) );
                act( () => lastCall( routerPost ).options.onError?.( { sub_path: 'Sub path wajib', http_method: 'Salah' } ) );

                expect( toastError ).toHaveBeenCalledWith( 'Sub path wajib' );
                expect( await screen.findByRole( 'button', { name: /Simpan Endpoint & Schema ke Database/ } ) ).toBeEnabled();
            } );

            it( 'falls back to a generic error when there is no message', async () =>
            {
                const user = await openAddTab();

                await user.click( screen.getByRole( 'button', { name: /Simpan Endpoint & Schema ke Database/ } ) );
                act( () => lastCall( routerPost ).options.onError?.( {} ) );

                expect( toastError ).toHaveBeenCalledWith( 'Gagal menyimpan endpoint & schema.' );
            } );
        } );
    } );

    describe( 'tab 3: whitelist', () =>
    {
        async function openWhitelist ( item: ItemShort = restrictedItem )
        {
            const user = userEvent.setup();
            renderModal( { item } );
            await openTab( user, /3\. Whitelist Sub-Paths/ );
            return user;
        }

        it( 'starts in ALL mode without an input when there is no whitelist', async () =>
        {
            await openWhitelist( baseItem );

            expect( screen.queryByPlaceholderText( /contoh: master-program-studi, mahasiswa/ ) ).not.toBeInTheDocument();
        } );

        it( 'starts restricted and lists the existing whitelist', async () =>
        {
            await openWhitelist();

            expect( whitelistInput() ).toBeInTheDocument();
            expect( screen.getByText( '/users' ) ).toBeInTheDocument();
            expect( screen.getByText( '/reports' ) ).toBeInTheDocument();
            expect( screen.getByText( 'Daftar Whitelist (2)' ) ).toBeInTheDocument();
        } );

        it( 'reveals the input after switching to Whitelist Tertentu', async () =>
        {
            const user = await openWhitelist( baseItem );

            await user.click( screen.getByRole( 'button', { name: /Whitelist Tertentu/ } ) );

            expect( whitelistInput() ).toBeInTheDocument();
            expect( screen.getByText( 'Belum ada endpoint yang dimasukkan ke whitelist.' ) ).toBeInTheDocument();
        } );

        it( 'adds a sub-path, strips the leading slash and clears the input', async () =>
        {
            const user = await openWhitelist();

            await user.type( whitelistInput(), '/mahasiswa/*' );
            await user.click( screen.getByRole( 'button', { name: 'Tambah' } ) );

            expect( screen.getByText( '/mahasiswa/*' ) ).toBeInTheDocument();
            expect( whitelistInput() ).toHaveValue( '' );
            expect( screen.getByText( 'Daftar Whitelist (3)' ) ).toBeInTheDocument();
        } );

        it( 'adds on Enter', async () =>
        {
            const user = await openWhitelist();

            await user.type( whitelistInput(), 'prodi{Enter}' );

            expect( screen.getByText( '/prodi' ) ).toBeInTheDocument();
        } );

        it( 'ignores blank and duplicate entries', async () =>
        {
            const user = await openWhitelist();

            await user.type( whitelistInput(), '   ' );
            await user.click( screen.getByRole( 'button', { name: 'Tambah' } ) );
            await user.type( whitelistInput(), '/users' );
            await user.click( screen.getByRole( 'button', { name: 'Tambah' } ) );

            expect( screen.getByText( 'Daftar Whitelist (2)' ) ).toBeInTheDocument();
        } );

        it( 'adds from the schema suggestions and skips the root path', async () =>
        {
            const user = await openWhitelist( { ...baseItem, allow_endpoints: [ 'reports' ] } );

            await user.click( screen.getByRole( 'button', { name: '+/(root)' } ) );
            expect( screen.getByText( 'Daftar Whitelist (1)' ) ).toBeInTheDocument();

            await user.click( screen.getByRole( 'button', { name: '+/users' } ) );
            expect( screen.getByText( 'Daftar Whitelist (2)' ) ).toBeInTheDocument();
            expect( screen.getByText( '/users' ) ).toBeInTheDocument();
        } );

        it( 'removes a single entry', async () =>
        {
            const user = await openWhitelist();

            await user.click( screen.getAllByTitle( 'Hapus endpoint ini' )[ 0 ] );

            expect( screen.queryByText( '/users' ) ).not.toBeInTheDocument();
            expect( screen.getByText( '/reports' ) ).toBeInTheDocument();
        } );

        it( 'clears everything with Hapus Semua', async () =>
        {
            const user = await openWhitelist();

            await user.click( screen.getByRole( 'button', { name: 'Hapus Semua' } ) );

            expect( screen.getByText( 'Belum ada endpoint yang dimasukkan ke whitelist.' ) ).toBeInTheDocument();
            expect( screen.queryByRole( 'button', { name: 'Hapus Semua' } ) ).not.toBeInTheDocument();
        } );

        describe( 'saving', () =>
        {
            it( 'patches the whitelist when restricted', async () =>
            {
                const user = await openWhitelist();

                await user.click( screen.getAllByTitle( 'Hapus endpoint ini' )[ 0 ] );
                await user.click( screen.getByRole( 'button', { name: /Simpan Whitelist ke Database/ } ) );

                expect( routerPatch ).toHaveBeenCalledTimes( 1 );
                const { url, data, options } = lastCall( routerPatch );
                expect( url ).toBe( '/items/42/allowed-endpoints' );
                expect( data ).toEqual( { allow_endpoints: [ 'reports' ] } );
                expect( options.preserveScroll ).toBe( true );
            } );

            it( 'sends null in ALL mode even when entries exist', async () =>
            {
                const user = await openWhitelist();

                await user.click( screen.getByRole( 'button', { name: /Semua Endpoint \(ALL\)/ } ) );
                await user.click( screen.getByRole( 'button', { name: /Simpan Whitelist ke Database/ } ) );

                expect( lastCall( routerPatch ).data ).toEqual( { allow_endpoints: null } );
            } );

            it( 'sends null when restricted but the list is empty', async () =>
            {
                const user = await openWhitelist();

                await user.click( screen.getByRole( 'button', { name: 'Hapus Semua' } ) );
                await user.click( screen.getByRole( 'button', { name: /Simpan Whitelist ke Database/ } ) );

                expect( lastCall( routerPatch ).data ).toEqual( { allow_endpoints: null } );
            } );

            it( 'shows the saving state while the request runs', async () =>
            {
                const user = await openWhitelist();

                await user.click( screen.getByRole( 'button', { name: /Simpan Whitelist ke Database/ } ) );

                expect( screen.getByRole( 'button', { name: /Menyimpan/ } ) ).toBeDisabled();
            } );

            it( 'notifies and re-enables saving on success', async () =>
            {
                const user = await openWhitelist();

                await user.click( screen.getByRole( 'button', { name: /Simpan Whitelist ke Database/ } ) );
                act( () => lastCall( routerPatch ).options.onSuccess?.() );

                expect( toastSuccess ).toHaveBeenCalledWith( 'Daftar Allowed Endpoints berhasil disimpan ke database!' );
                expect( screen.getByRole( 'button', { name: /Simpan Whitelist ke Database/ } ) ).toBeEnabled();
            } );

            it( 'shows the first error on failure', async () =>
            {
                const user = await openWhitelist();

                await user.click( screen.getByRole( 'button', { name: /Simpan Whitelist ke Database/ } ) );
                act( () => lastCall( routerPatch ).options.onError?.( { allow_endpoints: 'Format salah' } ) );

                expect( toastError ).toHaveBeenCalledWith( 'Format salah' );
                expect( screen.getByRole( 'button', { name: /Simpan Whitelist ke Database/ } ) ).toBeEnabled();
            } );

            it( 'falls back to a generic error when there is no message', async () =>
            {
                const user = await openWhitelist();

                await user.click( screen.getByRole( 'button', { name: /Simpan Whitelist ke Database/ } ) );
                act( () => lastCall( routerPatch ).options.onError?.( {} ) );

                expect( toastError ).toHaveBeenCalledWith( 'Gagal menyimpan allowed endpoints.' );
            } );
        } );
    } );
} );