import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MasterUrlEdit from '@/pages/master-urls/edit';
import type { MasterUrlOption } from '@/types';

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
    update: ( id: number ) => ( { url: `/master-urls/${ id }` } ),
    index: () => ( { url: '/master-urls' } ),
} ) );

vi.mock( '@/routes', () => ( {
    dashboard: () => '/dashboard',
} ) );

vi.mock( '@/lib/generateToken', () => ( {
    generateToken: () => `token-${ ++tokenCounter }`,
} ) );

const masterUrl = {
    id: 5,
    original_name: 'Backend A',
    original_url: 'https://a.example.com/api',
    original_token: 'original-token-old',
} as MasterUrlOption;

function field ( label: string | RegExp ): HTMLInputElement
{
    return screen.getByLabelText( label ) as HTMLInputElement;
}

describe( 'MasterUrlEdit', () =>
{
    beforeEach( () =>
    {
        formState = { errors: {}, processing: false };
        tokenCounter = 0;
    } );

    describe( 'rendering', () =>
    {
        it( 'renders the page title with the master name', () =>
        {
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            expect( document.querySelector( 'title' ) ).toHaveTextContent( 'Edit: Backend A' );
        } );

        it( 'renders the heading and the name subtitle', () =>
        {
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            expect( screen.getByRole( 'heading', { level: 1, name: 'Edit Master URL' } ) ).toBeInTheDocument();
            expect( screen.getByText( 'Backend A' ) ).toBeInTheDocument();
        } );

        it( 'links Kembali and Batal back to the index', () =>
        {
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            expect( screen.getByRole( 'link', { name: /Kembali/ } ) ).toHaveAttribute( 'href', '/master-urls' );
            expect( screen.getByRole( 'link', { name: 'Batal' } ) ).toHaveAttribute( 'href', '/master-urls' );
        } );

        it( 'submits the form to the update route with PUT', () =>
        {
            const { container } = render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            const form = container.querySelector( 'form' ) as HTMLFormElement;
            expect( form ).toHaveAttribute( 'action', '/master-urls/5' );
            expect( form ).toHaveAttribute( 'method', 'put' );
        } );

        it( 'prefills every field from the master url', () =>
        {
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            expect( field( /Nama Master URL/ ) ).toHaveValue( 'Backend A' );
            expect( field( /Original URL/ ) ).toHaveValue( 'https://a.example.com/api' );
            expect( field( /Original Token/ ) ).toHaveValue( 'original-token-old' );
        } );

        it( 'renders every field with the right name and type', () =>
        {
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            expect( field( /Nama Master URL/ ) ).toHaveAttribute( 'name', 'original_name' );
            expect( field( /Original URL/ ) ).toHaveAttribute( 'name', 'original_url' );
            expect( field( /Original URL/ ) ).toHaveAttribute( 'type', 'url' );
            expect( field( /Original Token/ ) ).toHaveAttribute( 'name', 'original_token' );
        } );

        it( 'focuses the name field', () =>
        {
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            expect( field( /Nama Master URL/ ) ).toHaveFocus();
        } );
    } );

    describe( 'token generation', () =>
    {
        it( 'regenerates original_token without touching the other fields', async () =>
        {
            const user = userEvent.setup();
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            await user.click( screen.getByTitle( 'Generate token baru' ) );

            expect( field( /Original Token/ ).value ).toMatch( /^token-\d+$/ );
            expect( field( /Nama Master URL/ ) ).toHaveValue( 'Backend A' );
            expect( field( /Original URL/ ) ).toHaveValue( 'https://a.example.com/api' );
        } );
    } );

    describe( 'validation errors', () =>
    {
        it( 'shows no error messages by default', () =>
        {
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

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
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            for ( const message of Object.values( formState.errors ) )
            {
                expect( screen.getByText( message ) ).toBeInTheDocument();
            }
        } );

        it( 'shows only the errors that exist', () =>
        {
            formState = { errors: { original_url: 'URL tidak valid' }, processing: false };
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            expect( screen.getByText( 'URL tidak valid' ) ).toBeInTheDocument();
            expect( document.querySelectorAll( 'p.text-destructive' ) ).toHaveLength( 1 );
        } );
    } );

    describe( 'submit button', () =>
    {
        it( 'shows Simpan Perubahan as an enabled submit button by default', () =>
        {
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            const button = screen.getByRole( 'button', { name: 'Simpan Perubahan' } );
            expect( button ).toBeEnabled();
            expect( button ).toHaveAttribute( 'type', 'submit' );
        } );

        it( 'shows Menyimpan... and disables the button while processing', () =>
        {
            formState = { errors: {}, processing: true };
            render( <MasterUrlEdit masterUrl={ masterUrl } /> );

            expect( screen.getByRole( 'button', { name: 'Menyimpan...' } ) ).toBeDisabled();
            expect( screen.queryByRole( 'button', { name: 'Simpan Perubahan' } ) ).not.toBeInTheDocument();
        } );
    } );
} );