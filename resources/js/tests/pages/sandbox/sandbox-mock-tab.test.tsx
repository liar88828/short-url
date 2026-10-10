import type { ComponentProps } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SandboxMockTab } from '@/pages/sandbox/sandbox-mock-tab';

const routerPost = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();
const fetchMock = vi.fn();
const extractAllLeafFields = vi.fn();
const inferPhpFakerCode = vi.fn();
const generateNestedMockFromJson = vi.fn();

vi.mock( '@inertiajs/react', () => ( {
    router: { post: ( ...args: unknown[] ) => routerPost( ...args ) },
} ) );

vi.mock( '@/actions/App/Http/Controllers/FakerDefinitionController', () => ( {
    store: () => ( { url: '/faker-definitions' } ),
    generate: () => ( { url: '/faker-definitions/generate' } ),
} ) );

vi.mock( '@/lib/faker-options', () => ( {
    extractAllLeafFields: ( ...args: unknown[] ) => extractAllLeafFields( ...args ),
    inferPhpFakerCode: ( ...args: unknown[] ) => inferPhpFakerCode( ...args ),
    generateNestedMockFromJson: ( ...args: unknown[] ) => generateNestedMockFromJson( ...args ),
} ) );

vi.mock( 'sonner', () => ( {
    toast: {
        success: ( ...args: unknown[] ) => toastSuccess( ...args ),
        error: ( ...args: unknown[] ) => toastError( ...args ),
    },
} ) );

vi.mock( '@/components/copy-button', () => ( {
    CopyButton: ( { text, label }: { text: string; label: string } ) => (
        <button type="button" data-text={ text }>
            { label }
        </button>
    ),
} ) );

type Props = ComponentProps<typeof SandboxMockTab>;

const expectedFields = [
    { key: 'name', faker_method: 'fake()->name()' },
    { key: 'age', faker_method: 'fake()->word()' },
];

function renderTab ( props: Partial<Props> = {} )
{
    const setMockResponseJson = vi.fn();
    render( <SandboxMockTab mockResponseJson='{"name":"x"}' setMockResponseJson={ setMockResponseJson } { ...props } /> );

    return { setMockResponseJson };
}

function mockGenerateResponse ( payload: unknown, { ok = true, status = 200 } = {} )
{
    fetchMock.mockResolvedValue( { ok, status, json: async () => payload } );
}

function requestBody (): Record<string, unknown>
{
    return JSON.parse( fetchMock.mock.calls[ fetchMock.mock.calls.length - 1 ][ 1 ].body );
}

function lastPost ()
{
    const [ url, data, options ] = routerPost.mock.calls[ routerPost.mock.calls.length - 1 ];
    return { url, data, options };
}

const checkButton = () => screen.getByRole( 'button', { name: /Check Mock Response/ } );
const saveButton = () => screen.getByRole( 'button', { name: /Simpan ke Faker Definitions/ } );

describe( 'SandboxMockTab', () =>
{
    beforeEach( () =>
    {
        routerPost.mockReset();
        toastSuccess.mockReset();
        toastError.mockReset();
        fetchMock.mockReset();
        extractAllLeafFields.mockReset().mockReturnValue( [
            { key: 'name', fakerMethod: 'fake()->name()' },
            { key: 'age' },
        ] );
        inferPhpFakerCode.mockReset().mockReturnValue( 'PHP_CODE' );
        generateNestedMockFromJson.mockReset().mockReturnValue( { fallback: true } );
        vi.stubGlobal( 'fetch', fetchMock );
    } );

    afterEach( () =>
    {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    } );

    describe( 'rendering', () =>
    {
        it( 'shows the editor with the current mock json', () =>
        {
            renderTab( { mockResponseJson: '{"a":1}' } );

            expect( screen.getByLabelText( /Isi Respons Tiruan/ ) ).toHaveValue( '{"a":1}' );
        } );

        it( 'updates the parent when the editor changes', () =>
        {
            const { setMockResponseJson } = renderTab();

            fireEvent.change( screen.getByLabelText( /Isi Respons Tiruan/ ), { target: { value: '{"b":2}' } } );

            expect( setMockResponseJson ).toHaveBeenCalledWith( '{"b":2}' );
        } );

        it( 'passes the mock json to the copy button', () =>
        {
            renderTab( { mockResponseJson: '{"a":1}' } );

            expect( screen.getByRole( 'button', { name: 'Salin Mock' } ) ).toHaveAttribute( 'data-text', '{"a":1}' );
        } );

        it( 'hides the save button without an itemShortId', () =>
        {
            renderTab();

            expect( checkButton() ).toBeInTheDocument();
            expect( screen.queryByRole( 'button', { name: /Simpan ke Faker Definitions/ } ) ).not.toBeInTheDocument();
        } );

        it( 'shows the save button with an itemShortId', () =>
        {
            renderTab( { itemShortId: 7 } );

            expect( saveButton() ).toBeEnabled();
        } );

        it( 'does not show a generated result initially', () =>
        {
            renderTab();

            expect( screen.queryByText( /Hasil Generate JSON/ ) ).not.toBeInTheDocument();
        } );
    } );

    describe( 'format json', () =>
    {
        it( 'formats valid json and notifies', async () =>
        {
            const user = userEvent.setup();
            const { setMockResponseJson } = renderTab( { mockResponseJson: '{"a":1}' } );

            await user.click( screen.getByRole( 'button', { name: 'Format JSON' } ) );

            expect( setMockResponseJson ).toHaveBeenCalledWith( '{\n  "a": 1\n}' );
            expect( toastSuccess ).toHaveBeenCalledWith( 'JSON Mock berhasil diformat.' );
        } );

        it( 'reports an error for invalid json and leaves the value alone', async () =>
        {
            const user = userEvent.setup();
            const { setMockResponseJson } = renderTab( { mockResponseJson: '{bad' } );

            await user.click( screen.getByRole( 'button', { name: 'Format JSON' } ) );

            expect( setMockResponseJson ).not.toHaveBeenCalled();
            expect( toastError ).toHaveBeenCalledWith( 'JSON Mock tidak valid' );
        } );
    } );

    describe( 'check mock response', () =>
    {
        it( 'posts the request body to the generate endpoint', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( { success: true, data: { name: 'Budi' }, source: 'faker_engine' } );
            renderTab( {
                itemShortId: '7',
                schemaPayloadId: 9,
                subPath: 'users',
                httpMethod: 'POST',
            } );

            await user.click( checkButton() );
            await waitFor( () => expect( toastSuccess ).toHaveBeenCalled() );

            const [ url, options ] = fetchMock.mock.calls[ 0 ];
            expect( url ).toBe( '/faker-definitions/generate' );
            expect( options.method ).toBe( 'POST' );
            expect( options.headers[ 'Content-Type' ] ).toBe( 'application/json' );
            expect( options.headers.Accept ).toBe( 'application/json' );
            expect( requestBody() ).toEqual( {
                item_short_id: 7,
                schema_payload_id: 9,
                sub_path: 'users',
                http_method: 'POST',
                faker_fields: expectedFields,
                response_schema: null,
                mock_response: { name: 'x' },
                item_count: 3,
                is_array: false,
            } );
        } );

        it( 'uses defaults when no identifiers are given', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( { success: true, data: {} } );
            renderTab();

            await user.click( checkButton() );
            await waitFor( () => expect( toastSuccess ).toHaveBeenCalled() );

            expect( requestBody() ).toMatchObject( {
                item_short_id: null,
                schema_payload_id: null,
                sub_path: '',
                http_method: 'GET',
            } );
        } );

        it( 'sends the decoded XSRF cookie', async () =>
        {
            const user = userEvent.setup();
            document.cookie = 'XSRF-TOKEN=abc%3D';
            mockGenerateResponse( { success: true, data: {} } );
            renderTab();

            await user.click( checkButton() );
            await waitFor( () => expect( toastSuccess ).toHaveBeenCalled() );

            expect( fetchMock.mock.calls[ 0 ][ 1 ].headers[ 'X-XSRF-TOKEN' ] ).toBe( 'abc=' );
        } );

        it( 'sends an empty XSRF header without the cookie', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( { success: true, data: {} } );
            renderTab();

            await user.click( checkButton() );
            await waitFor( () => expect( toastSuccess ).toHaveBeenCalled() );

            expect( fetchMock.mock.calls[ 0 ][ 1 ].headers[ 'X-XSRF-TOKEN' ] ).toBe( '' );
        } );

        it( 'extracts fields from the mock first, then the schema, then an empty object', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( { success: true, data: {} } );

            const { unmount } = render(
                <SandboxMockTab
                    mockResponseJson='{"m":1}'
                    setMockResponseJson={ vi.fn() }
                    generatedSchemaJson='{"type":"object"}'
                />,
            );
            await user.click( checkButton() );
            await waitFor( () => expect( extractAllLeafFields ).toHaveBeenCalledTimes( 1 ) );
            expect( extractAllLeafFields ).toHaveBeenLastCalledWith( { m: 1 } );
            unmount();

            render(
                <SandboxMockTab mockResponseJson="" setMockResponseJson={ vi.fn() } generatedSchemaJson='{"type":"object"}' />,
            );
            await user.click( checkButton() );
            await waitFor( () => expect( extractAllLeafFields ).toHaveBeenCalledTimes( 2 ) );
            expect( extractAllLeafFields ).toHaveBeenLastCalledWith( { type: 'object' } );
            unmount();

            render( <SandboxMockTab mockResponseJson="not json" setMockResponseJson={ vi.fn() } /> );
            await user.click( checkButton() );
            await waitFor( () => expect( extractAllLeafFields ).toHaveBeenCalledTimes( 3 ) );
            expect( extractAllLeafFields ).toHaveBeenLastCalledWith( {} );
        } );

        it( 'sends the parsed schema', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( { success: true, data: {} } );
            renderTab( { generatedSchemaJson: '{"type":"object"}' } );

            await user.click( checkButton() );
            await waitFor( () => expect( toastSuccess ).toHaveBeenCalled() );

            expect( requestBody().response_schema ).toEqual( { type: 'object' } );
        } );

        it( 'derives is_array and item_count from an array mock', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( { success: true, data: [] } );
            renderTab( { mockResponseJson: '[1,2,3,4]' } );

            await user.click( checkButton() );
            await waitFor( () => expect( toastSuccess ).toHaveBeenCalled() );

            expect( requestBody() ).toMatchObject( { is_array: true, item_count: 4 } );
        } );

        it( 'uses at least one item for an empty array mock', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( { success: true, data: [] } );
            renderTab( { mockResponseJson: '[]' } );

            await user.click( checkButton() );
            await waitFor( () => expect( toastSuccess ).toHaveBeenCalled() );

            expect( requestBody() ).toMatchObject( { is_array: true, item_count: 1 } );
        } );

        it( 'treats an array schema as an array with the default count', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( { success: true, data: [] } );
            renderTab( { mockResponseJson: '', generatedSchemaJson: '{"type":"array"}' } );

            await user.click( checkButton() );
            await waitFor( () => expect( toastSuccess ).toHaveBeenCalled() );

            expect( requestBody() ).toMatchObject( { is_array: true, item_count: 3 } );
        } );

        it( 'shows the server result, updates the editor and notifies', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( { success: true, data: { name: 'Budi' }, source: 'faker_engine', label: 'Users' } );
            const { setMockResponseJson } = renderTab();

            await user.click( checkButton() );

            const formatted = JSON.stringify( { name: 'Budi' }, null, 2 );
            expect( await screen.findByText( /Hasil Generate JSON/ ) ).toBeInTheDocument();
            expect( setMockResponseJson ).toHaveBeenCalledWith( formatted );
            expect( screen.getByText( 'faker_engine' ) ).toBeInTheDocument();
            expect( screen.getByText( /— Users/ ) ).toBeInTheDocument();
            expect( screen.getByRole( 'button', { name: 'Salin Hasil JSON' } ) ).toHaveAttribute( 'data-text', formatted );
            expect( toastSuccess ).toHaveBeenCalledWith(
                'Mock Response berhasil digenerate oleh Laravel Faker PHP Backend!',
                { description: 'Sumber generator: faker_engine' },
            );
        } );

        it( 'falls back to faker_engine as the source and omits a missing label', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( { success: true, data: {} } );
            renderTab();

            await user.click( checkButton() );

            expect( await screen.findByText( 'faker_engine' ) ).toBeInTheDocument();
            expect( screen.queryByText( /—/ ) ).not.toBeInTheDocument();
        } );

        it.each( [
            [ 'success is false', { success: false, data: {} } ],
            [ 'data is missing', { success: true } ],
        ] )( 'falls back to client generation when %s', async ( _name, payload ) =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( payload );
            const { setMockResponseJson } = renderTab( { generatedSchemaJson: '{"type":"object"}' } );

            await user.click( checkButton() );

            const formatted = JSON.stringify( { fallback: true }, null, 2 );
            expect( await screen.findByText( 'client_fallback' ) ).toBeInTheDocument();
            expect( generateNestedMockFromJson ).toHaveBeenCalledWith( { type: 'object' }, {}, expect.any( Number ) );
            expect( setMockResponseJson ).toHaveBeenCalledWith( formatted );
            expect( toastSuccess ).toHaveBeenCalledWith( 'Mock Response berhasil digenerate!' );
        } );

        it( 'reports a server HTTP error', async () =>
        {
            const user = userEvent.setup();
            mockGenerateResponse( {}, { ok: false, status: 500 } );
            const { setMockResponseJson } = renderTab();

            await user.click( checkButton() );

            await waitFor( () =>
                expect( toastError ).toHaveBeenCalledWith( 'Gagal mengecek Mock Response: Server HTTP error: 500' ),
            );
            expect( setMockResponseJson ).not.toHaveBeenCalled();
            expect( screen.queryByText( /Hasil Generate JSON/ ) ).not.toBeInTheDocument();
        } );

        it( 'reports a network error message', async () =>
        {
            const user = userEvent.setup();
            fetchMock.mockRejectedValue( new Error( 'boom' ) );
            renderTab();

            await user.click( checkButton() );

            await waitFor( () => expect( toastError ).toHaveBeenCalledWith( 'Gagal mengecek Mock Response: boom' ) );
        } );

        it( 'uses a generic message for non-Error rejections', async () =>
        {
            const user = userEvent.setup();
            fetchMock.mockRejectedValue( 'nope' );
            renderTab();

            await user.click( checkButton() );

            await waitFor( () =>
                expect( toastError ).toHaveBeenCalledWith( 'Gagal mengecek Mock Response: Terjadi kesalahan' ),
            );
        } );

        it( 'shows the testing state while the request runs and re-enables afterwards', async () =>
        {
            const user = userEvent.setup();
            let resolve!: ( value: unknown ) => void;
            fetchMock.mockReturnValue( new Promise( ( r ) => ( resolve = r ) ) );
            renderTab();

            await user.click( checkButton() );
            expect( screen.getByRole( 'button', { name: /Menguji Mock/ } ) ).toBeDisabled();

            await act( async () =>
            {
                resolve( { ok: true, status: 200, json: async () => ( { success: true, data: {} } ) } );
            } );

            expect( await screen.findByRole( 'button', { name: /Check Mock Response/ } ) ).toBeEnabled();
        } );

        it( 're-enables the button after an error', async () =>
        {
            const user = userEvent.setup();
            fetchMock.mockRejectedValue( new Error( 'boom' ) );
            renderTab();

            await user.click( checkButton() );

            expect( await screen.findByRole( 'button', { name: /Check Mock Response/ } ) ).toBeEnabled();
        } );
    } );

    describe( 'save to faker definitions', () =>
    {
        it( 'posts the definition', async () =>
        {
            const user = userEvent.setup();
            renderTab( {
                itemShortId: '7',
                schemaPayloadId: 9,
                subPath: '/users',
                httpMethod: 'post',
                label: 'My Label',
            } );

            await user.click( saveButton() );

            expect( routerPost ).toHaveBeenCalledTimes( 1 );
            const { url, data, options } = lastPost();
            expect( url ).toBe( '/faker-definitions' );
            expect( data ).toEqual( {
                item_short_id: 7,
                schema_payload_id: 9,
                label: 'My Label',
                sub_path: 'users',
                http_method: 'POST',
                faker_fields: expectedFields,
                php_code: 'PHP_CODE',
                sample_output: { name: 'x' },
                item_count: 3,
                is_array: false,
            } );
            expect( options.preserveScroll ).toBe( true );
        } );

        it( 'builds the default label from the path', async () =>
        {
            const user = userEvent.setup();
            renderTab( { itemShortId: 7, subPath: '/users' } );

            await user.click( saveButton() );

            expect( lastPost().data.label ).toBe( 'Faker Definition for /users' );
        } );

        it( 'builds the default label for the root path with the method', async () =>
        {
            const user = userEvent.setup();
            renderTab( { itemShortId: 7, httpMethod: 'put' } );

            await user.click( saveButton() );

            expect( lastPost().data.label ).toBe( 'Faker Definition Root (PUT)' );
            expect( lastPost().data.sub_path ).toBe( '' );
            expect( lastPost().data.schema_payload_id ).toBeNull();
        } );

        it( 'does not post and reports an error when the mock json is invalid', async () =>
        {
            const user = userEvent.setup();
            renderTab( { itemShortId: 7, mockResponseJson: '{bad' } );

            await user.click( saveButton() );

            expect( routerPost ).not.toHaveBeenCalled();
            expect( toastError ).toHaveBeenCalledWith( 'Format JSON Mock tidak valid. Mohon perbaiki sintaks JSON.' );
        } );

        it( 'adds a default status field when no leaf fields are found', async () =>
        {
            const user = userEvent.setup();
            extractAllLeafFields.mockReturnValue( [] );
            renderTab( { itemShortId: 7 } );

            await user.click( saveButton() );

            expect( lastPost().data.faker_fields ).toEqual( [ { key: 'status', faker_method: "'success'" } ] );
        } );

        it( 'posts a null sample output for an empty mock and reads the schema instead', async () =>
        {
            const user = userEvent.setup();
            renderTab( { itemShortId: 7, mockResponseJson: '', generatedSchemaJson: '{"type":"array"}' } );

            await user.click( saveButton() );

            expect( extractAllLeafFields ).toHaveBeenCalledWith( { type: 'array' } );
            expect( inferPhpFakerCode ).toHaveBeenCalledWith( { type: 'array' } );
            expect( lastPost().data ).toMatchObject( { sample_output: null, is_array: true, item_count: 3 } );
        } );

        it( 'ignores an invalid schema json', async () =>
        {
            const user = userEvent.setup();
            renderTab( { itemShortId: 7, generatedSchemaJson: '{bad' } );

            await user.click( saveButton() );

            expect( routerPost ).toHaveBeenCalledTimes( 1 );
            expect( toastError ).not.toHaveBeenCalled();
        } );

        it( 'derives is_array and item_count from an array mock', async () =>
        {
            const user = userEvent.setup();
            renderTab( { itemShortId: 7, mockResponseJson: '[1,2]' } );

            await user.click( saveButton() );

            expect( lastPost().data ).toMatchObject( { is_array: true, item_count: 2 } );
        } );

        it( 'shows the saving state while the request runs', async () =>
        {
            const user = userEvent.setup();
            renderTab( { itemShortId: 7 } );

            await user.click( saveButton() );

            expect( screen.getByRole( 'button', { name: /Menyimpan/ } ) ).toBeDisabled();
        } );

        it( 'shows Tersimpan on success and reverts after four seconds', async () =>
        {
            vi.useFakeTimers( { shouldAdvanceTime: true } );
            const user = userEvent.setup( { advanceTimers: vi.advanceTimersByTime } );
            renderTab( { itemShortId: 7 } );

            await user.click( saveButton() );
            act( () => lastPost().options.onSuccess() );

            expect( toastSuccess ).toHaveBeenCalledWith( 'Berhasil menyimpan ke Faker Definitions database!' );
            expect( screen.getByRole( 'button', { name: /Tersimpan/ } ) ).toBeInTheDocument();

            act( () =>
            {
                vi.advanceTimersByTime( 4000 );
            } );

            expect( screen.getByRole( 'button', { name: /Simpan ke Faker Definitions/ } ) ).toBeEnabled();
        } );

        it( 'shows the validation errors and re-enables saving on failure', async () =>
        {
            const user = userEvent.setup();
            renderTab( { itemShortId: 7 } );

            await user.click( saveButton() );
            act( () => lastPost().options.onError( { label: 'Label wajib', sub_path: 'Path salah' } ) );

            expect( toastError ).toHaveBeenCalledWith( 'Gagal menyimpan ke Faker Definitions', {
                description: 'Label wajib, Path salah',
            } );
            expect( screen.getByRole( 'button', { name: /Simpan ke Faker Definitions/ } ) ).toBeEnabled();
        } );
    } );
} );