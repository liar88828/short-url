import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ShortUrlEdit from '@/pages/short-urls/edit';

type FormState = { errors: Record<string, string>; processing: boolean };

let formState: FormState = { errors: {}, processing: false };
let tokenCounter = 0;
const toDatetimeLocal = vi.fn( ( value: string | null ) => ( value ? value.slice( 0, 16 ) : '' ) );

vi.mock( '@inertiajs/react', () => ( {
    Head: ( { title }: { title: string } ) => <title>{ title }</title>,
    Link: ( { href, children, ...rest }: { href: string; children: React.ReactNode } ) => (
        <a href={ href } { ...rest }>
            { children }
        </a>
    ),
    Form: ( {
        action,
        method,
        children,
    }: {
        action: string;
        method: string;
        children: ( state: FormState ) => React.ReactNode;
    } ) => (
        <form action={ action } method={ method }>
            { children( formState ) }
        </form>
    ),
} ) );

vi.mock( '@/actions/App/Http/Controllers/MasterUrlController', () => ( {
    update: ( id: number ) => ( { url: `/master-urls/${ id }` } ),
    index: () => ( { url: '/master-urls' } ),
} ) );

vi.mock( '@/routes', () => ( {
    dashboard: () => '/dashboard',
} ) );

vi.mock( '@/lib/generateToken', () => ( {
    generateToken: () => `token-${ ++tokenCounter }`,
} ) );

vi.mock( '@/lib/formater', () => ( {
    toDatetimeLocal: ( value: string | null ) => toDatetimeLocal( value ),
} ) );

const shortUrl = {
    id: 7,
    name: 'Sistem Magang',
    short_code: 'magang',
    original_url: 'https://example.com/magang',
    url_token: 'url-token-old',
    api_token: 'api-token-old',
    expired_at: '2999-06-15T10:30:00',
};

function field ( label: string | RegExp ): HTMLInputElement
{
    return screen.getByLabelText( label ) as HTMLInputElement;
}

describe( 'ShortUrlEdit', () =>
{
    beforeEach( () =>
    {
        formState = { errors: {}, processing: false };
        tokenCounter = 0;
        toDatetimeLocal.mockClear();
    } );

    describe( 'rendering', () =>
    {
        it( 'renders the page title with the short url name', () =>
        {
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( document.querySelector( 'title' ) ).toHaveTextContent( 'Edit: Sistem Magang' );
        } );

        it( 'renders the heading and the name subtitle', () =>
        {
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( screen.getByRole( 'heading', { level: 1, name: 'Edit Short URL' } ) ).toBeInTheDocument();
            expect( screen.getByText( 'Sistem Magang' ) ).toBeInTheDocument();
        } );

        it( 'links Kembali and Batal back to the index', () =>
        {
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( screen.getByRole( 'link', { name: /Kembali/ } ) ).toHaveAttribute( 'href', '/master-urls' );
            expect( screen.getByRole( 'link', { name: 'Batal' } ) ).toHaveAttribute( 'href', '/master-urls' );
        } );

        it( 'submits the form to the update route with PUT', () =>
        {
            const { container } = render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            const form = container.querySelector( 'form' ) as HTMLFormElement;
            expect( form ).toHaveAttribute( 'action', '/master-urls/7' );
            expect( form ).toHaveAttribute( 'method', 'put' );
        } );

        it( 'prefills every field from the short url', () =>
        {
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( field( 'Nama' ) ).toHaveValue( 'Sistem Magang' );
            expect( field( 'Short Code' ) ).toHaveValue( 'magang' );
            expect( field( /Original URL/ ) ).toHaveValue( 'https://example.com/magang' );
            expect( field( /URL Token/ ) ).toHaveValue( 'url-token-old' );
            expect( field( /API Token/ ) ).toHaveValue( 'api-token-old' );
            expect( field( /Tanggal Kadaluarsa/ ) ).toHaveValue( '2999-06-15T10:30' );
        } );

        it( 'passes expired_at through toDatetimeLocal', () =>
        {
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( toDatetimeLocal ).toHaveBeenCalledWith( '2999-06-15T10:30:00' );
        } );

        it( 'leaves the expiry empty when expired_at is null', () =>
        {
            render( <ShortUrlEdit shortUrl={ { ...shortUrl, expired_at: null } } /> );

            expect( toDatetimeLocal ).toHaveBeenCalledWith( null );
            expect( field( /Tanggal Kadaluarsa/ ) ).toHaveValue( '' );
        } );

        it( 'shows the current short url path', () =>
        {
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( screen.getByText( '/magang' ) ).toBeInTheDocument();
        } );

        it( 'renders every field with the right name and type', () =>
        {
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( field( 'Nama' ) ).toHaveAttribute( 'name', 'name' );
            expect( field( 'Short Code' ) ).toHaveAttribute( 'name', 'short_code' );
            expect( field( 'Short Code' ) ).toHaveAttribute( 'pattern', '[a-zA-Z0-9_-]+' );
            expect( field( /Original URL/ ) ).toHaveAttribute( 'name', 'original_url' );
            expect( field( /Original URL/ ) ).toHaveAttribute( 'type', 'url' );
            expect( field( /URL Token/ ) ).toHaveAttribute( 'name', 'url_token' );
            expect( field( /API Token/ ) ).toHaveAttribute( 'name', 'api_token' );
            expect( field( /Tanggal Kadaluarsa/ ) ).toHaveAttribute( 'name', 'expired_at' );
            expect( field( /Tanggal Kadaluarsa/ ) ).toHaveAttribute( 'type', 'datetime-local' );
        } );

        it( 'focuses the name field', () =>
        {
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( field( 'Nama' ) ).toHaveFocus();
        } );
    } );

    describe( 'token generation', () =>
    {
        it( 'regenerates url_token without touching api_token', async () =>
        {
            const user = userEvent.setup();
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            await user.click( screen.getAllByTitle( 'Generate token baru' )[ 0 ] );

            expect( field( /URL Token/ ).value ).toMatch( /^token-\d+$/ );
            expect( field( /API Token/ ) ).toHaveValue( 'api-token-old' );
        } );

        it( 'regenerates api_token without touching url_token', async () =>
        {
            const user = userEvent.setup();
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            await user.click( screen.getAllByTitle( 'Generate token baru' )[ 1 ] );

            expect( field( /API Token/ ).value ).toMatch( /^token-\d+$/ );
            expect( field( /URL Token/ ) ).toHaveValue( 'url-token-old' );
        } );
    } );

    describe( 'validation errors', () =>
    {
        it( 'shows no error messages by default', () =>
        {
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( document.querySelectorAll( 'p.text-destructive' ) ).toHaveLength( 0 );
        } );

        it( 'shows the error under each field', () =>
        {
            formState = {
                errors: {
                    name: 'Nama wajib',
                    short_code: 'Short code sudah dipakai',
                    original_url: 'URL tidak valid',
                    url_token: 'URL token wajib',
                    api_token: 'API token wajib',
                    expired_at: 'Tanggal tidak valid',
                },
                processing: false,
            };
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            for ( const message of Object.values( formState.errors ) )
            {
                expect( screen.getByText( message ) ).toBeInTheDocument();
            }
        } );

        it( 'shows only the errors that exist', () =>
        {
            formState = { errors: { name: 'Nama wajib' }, processing: false };
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( screen.getByText( 'Nama wajib' ) ).toBeInTheDocument();
            expect( document.querySelectorAll( 'p.text-destructive' ) ).toHaveLength( 1 );
        } );
    } );

    describe( 'submit button', () =>
    {
        it( 'shows Simpan Perubahan as an enabled submit button by default', () =>
        {
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            const button = screen.getByRole( 'button', { name: 'Simpan Perubahan' } );
            expect( button ).toBeEnabled();
            expect( button ).toHaveAttribute( 'type', 'submit' );
        } );

        it( 'shows Menyimpan... and disables the button while processing', () =>
        {
            formState = { errors: {}, processing: true };
            render( <ShortUrlEdit shortUrl={ shortUrl } /> );

            expect( screen.getByRole( 'button', { name: 'Menyimpan...' } ) ).toBeDisabled();
            expect( screen.queryByRole( 'button', { name: 'Simpan Perubahan' } ) ).not.toBeInTheDocument();
        } );
    } );
} );