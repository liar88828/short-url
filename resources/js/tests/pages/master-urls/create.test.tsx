import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MasterUrlCreate from '@/pages/master-urls/create';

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

describe( 'MasterUrlCreate', () =>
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
            render( <MasterUrlCreate /> );

            expect( document.querySelector( 'title' ) ).toHaveTextContent( 'Tambah Master URL' );
            expect( screen.getByRole( 'heading', { level: 1, name: 'Tambah Master URL' } ) ).toBeInTheDocument();
        } );

        it( 'links Kembali and Batal back to the index', () =>
        {
            render( <MasterUrlCreate /> );

            expect( screen.getByRole( 'link', { name: /Kembali/ } ) ).toHaveAttribute( 'href', '/master-urls' );
            expect( screen.getByRole( 'link', { name: 'Batal' } ) ).toHaveAttribute( 'href', '/master-urls' );
        } );

        it( 'posts the form to the store route', () =>
        {
            const { container } = render( <MasterUrlCreate /> );

            const form = container.querySelector( 'form' ) as HTMLFormElement;
            expect( form ).toHaveAttribute( 'action', '/master-urls' );
            expect( form ).toHaveAttribute( 'method', 'post' );
        } );

        it( 'renders every field with the right name and type', () =>
        {
            render( <MasterUrlCreate /> );

            expect( field( /Nama Master URL/ ) ).toHaveAttribute( 'name', 'original_name' );
            expect( field( /Original URL/ ) ).toHaveAttribute( 'name', 'original_url' );
            expect( field( /Original URL/ ) ).toHaveAttribute( 'type', 'url' );
            expect( field( /Original Token/ ) ).toHaveAttribute( 'name', 'original_token' );
        } );

        it( 'focuses the name field', () =>
        {
            render( <MasterUrlCreate /> );

            expect( field( /Nama Master URL/ ) ).toHaveFocus();
        } );

        it( 'prefills original_token with a generated token and leaves the rest empty', () =>
        {
            render( <MasterUrlCreate /> );

            expect( field( /Original Token/ ).value ).toMatch( /^token-\d+$/ );
            expect( field( /Nama Master URL/ ) ).toHaveValue( '' );
            expect( field( /Original URL/ ) ).toHaveValue( '' );
        } );
    } );

    describe( 'token generation', () =>
    {
        it( 'regenerates original_token without touching the other fields', async () =>
        {
            const user = userEvent.setup();
            render( <MasterUrlCreate /> );
            const before = field( /Original Token/ ).value;

            await user.click( screen.getByTitle( 'Generate token baru' ) );

            expect( field( /Original Token/ ).value ).toMatch( /^token-\d+$/ );
            expect( field( /Original Token/ ).value ).not.toBe( before );
            expect( field( /Nama Master URL/ ) ).toHaveValue( '' );
            expect( field( /Original URL/ ) ).toHaveValue( '' );
        } );
    } );

    describe( 'validation errors', () =>
    {
        it( 'shows no error messages by default', () =>
        {
            render( <MasterUrlCreate /> );

            expect( document.querySelectorAll( 'p.text-destructive' ) ).toHaveLength( 0 );
        } );

        it( 'shows the error under each field', () =>
        {
            formState = {
                errors: {
                    original_name: 'Nama wajib',
                    original_url: 'URL tidak valid',
                    original_token: 'Token wajib',
                },
                processing: false,
            };
            render( <MasterUrlCreate /> );

            for ( const message of Object.values( formState.errors ) )
            {
                expect( screen.getByText( message ) ).toBeInTheDocument();
            }
        } );

        it( 'shows only the errors that exist', () =>
        {
            formState = { errors: { original_token: 'Token wajib' }, processing: false };
            render( <MasterUrlCreate /> );

            expect( screen.getByText( 'Token wajib' ) ).toBeInTheDocument();
            expect( document.querySelectorAll( 'p.text-destructive' ) ).toHaveLength( 1 );
        } );
    } );

    describe( 'submit button', () =>
    {
        it( 'shows Simpan Master URL as an enabled submit button by default', () =>
        {
            render( <MasterUrlCreate /> );

            const button = screen.getByRole( 'button', { name: 'Simpan Master URL' } );
            expect( button ).toBeEnabled();
            expect( button ).toHaveAttribute( 'type', 'submit' );
        } );

        it( 'shows Menyimpan... and disables the button while processing', () =>
        {
            formState = { errors: {}, processing: true };
            render( <MasterUrlCreate /> );

            expect( screen.getByRole( 'button', { name: 'Menyimpan...' } ) ).toBeDisabled();
            expect( screen.queryByRole( 'button', { name: 'Simpan Master URL' } ) ).not.toBeInTheDocument();
        } );
    } );
} );