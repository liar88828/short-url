import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ShortUrlCreate from '@/pages/short-urls/create';

type FormState = { errors: Record<string, string>; processing: boolean };

let formState: FormState = { errors: {}, processing: false };
let tokenCounter = 0;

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
    store: () => ( { url: '/master-urls' } ),
    index: () => ( { url: '/master-urls' } ),
} ) );

vi.mock( '@/routes', () => ( {
    dashboard: () => '/dashboard',
} ) );

vi.mock( '@/lib/generateToken', () => ( {
    generateToken: () => `token-${ ++tokenCounter }`,
} ) );

function field ( label: string | RegExp ): HTMLInputElement
{
    return screen.getByLabelText( label ) as HTMLInputElement;
}

describe( 'ShortUrlCreate', () =>
{
    beforeEach( () =>
    {
        formState = { errors: {}, processing: false };
        tokenCounter = 0;
    } );

    describe( 'rendering', () =>
    {
        it( 'renders the page title and heading', () =>
        {
            render( <ShortUrlCreate /> );

            expect( document.querySelector( 'title' ) ).toHaveTextContent( 'Tambah Short URL' );
            expect( screen.getByRole( 'heading', { level: 1, name: 'Tambah Short URL' } ) ).toBeInTheDocument();
        } );

        it( 'links Kembali and Batal back to the index', () =>
        {
            render( <ShortUrlCreate /> );

            expect( screen.getByRole( 'link', { name: /Kembali/ } ) ).toHaveAttribute( 'href', '/master-urls' );
            expect( screen.getByRole( 'link', { name: 'Batal' } ) ).toHaveAttribute( 'href', '/master-urls' );
        } );

        it( 'posts the form to the store route', () =>
        {
            const { container } = render( <ShortUrlCreate /> );

            const form = container.querySelector( 'form' ) as HTMLFormElement;
            expect( form ).toHaveAttribute( 'action', '/master-urls' );
            expect( form ).toHaveAttribute( 'method', 'post' );
        } );

        it( 'renders every field with the right name and type', () =>
        {
            render( <ShortUrlCreate /> );

            expect( field( 'Nama' ) ).toHaveAttribute( 'name', 'name' );
            expect( field( 'Short Code' ) ).toHaveAttribute( 'name', 'short_code' );
            expect( field( /Original URL/ ) ).toHaveAttribute( 'name', 'original_url' );
            expect( field( /Original URL/ ) ).toHaveAttribute( 'type', 'url' );
            expect( field( /URL Token/ ) ).toHaveAttribute( 'name', 'url_token' );
            expect( field( /API Token/ ) ).toHaveAttribute( 'name', 'api_token' );
            expect( field( /Tanggal Kadaluarsa/ ) ).toHaveAttribute( 'name', 'expired_at' );
            expect( field( /Tanggal Kadaluarsa/ ) ).toHaveAttribute( 'type', 'datetime-local' );
        } );

        it( 'restricts short_code to letters, digits, dash and underscore', () =>
        {
            render( <ShortUrlCreate /> );

            expect( field( 'Short Code' ) ).toHaveAttribute( 'pattern', '[a-zA-Z0-9_-]+' );
        } );

        it( 'focuses the name field', () =>
        {
            render( <ShortUrlCreate /> );

            expect( field( 'Nama' ) ).toHaveFocus();
        } );

        it( 'prefills url_token with a generated token and leaves the rest empty', () =>
        {
            render( <ShortUrlCreate /> );

            expect( field( /URL Token/ ).value ).toMatch( /^token-\d+$/ );
            expect( field( 'Nama' ) ).toHaveValue( '' );
            expect( field( 'Short Code' ) ).toHaveValue( '' );
            expect( field( /Original URL/ ) ).toHaveValue( '' );
            expect( field( /API Token/ ) ).toHaveValue( '' );
            expect( field( /Tanggal Kadaluarsa/ ) ).toHaveValue( '' );
        } );
    } );

    describe( 'token generation', () =>
    {
        it( 'regenerates url_token without touching api_token', async () =>
        {
            const user = userEvent.setup();
            render( <ShortUrlCreate /> );
            const before = field( /URL Token/ ).value;

            await user.click( screen.getAllByTitle( 'Generate token baru' )[ 0 ] );

            expect( field( /URL Token/ ).value ).toMatch( /^token-\d+$/ );
            expect( field( /URL Token/ ).value ).not.toBe( before );
            expect( field( /API Token/ ) ).toHaveValue( '' );
        } );

        it( 'fills api_token without touching url_token', async () =>
        {
            const user = userEvent.setup();
            render( <ShortUrlCreate /> );
            const urlTokenBefore = field( /URL Token/ ).value;

            await user.click( screen.getAllByTitle( 'Generate token baru' )[ 1 ] );

            expect( field( /API Token/ ).value ).toMatch( /^token-\d+$/ );
            expect( field( /URL Token/ ) ).toHaveValue( urlTokenBefore );
        } );
    } );

    describe( 'validation errors', () =>
    {
        it( 'shows no error messages by default', () =>
        {
            render( <ShortUrlCreate /> );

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
            render( <ShortUrlCreate /> );

            for ( const message of Object.values( formState.errors ) )
            {
                expect( screen.getByText( message ) ).toBeInTheDocument();
            }
        } );

        it( 'shows only the errors that exist', () =>
        {
            formState = { errors: { short_code: 'Short code sudah dipakai' }, processing: false };
            render( <ShortUrlCreate /> );

            expect( screen.getByText( 'Short code sudah dipakai' ) ).toBeInTheDocument();
            expect( document.querySelectorAll( 'p.text-destructive' ) ).toHaveLength( 1 );
        } );
    } );

    describe( 'submit button', () =>
    {
        it( 'shows Simpan as an enabled submit button by default', () =>
        {
            render( <ShortUrlCreate /> );

            const button = screen.getByRole( 'button', { name: 'Simpan' } );
            expect( button ).toBeEnabled();
            expect( button ).toHaveAttribute( 'type', 'submit' );
        } );

        it( 'shows Menyimpan... and disables the button while processing', () =>
        {
            formState = { errors: {}, processing: true };
            render( <ShortUrlCreate /> );

            expect( screen.getByRole( 'button', { name: 'Menyimpan...' } ) ).toBeDisabled();
            expect( screen.queryByRole( 'button', { name: 'Simpan' } ) ).not.toBeInTheDocument();
        } );
    } );
} );