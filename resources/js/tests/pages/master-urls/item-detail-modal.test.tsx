import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ItemDetailModal } from '@/pages/master-urls/item-detail-modal';
import type { ItemShort, MasterUrl } from '@/types';

vi.mock( '@inertiajs/react', () => ( {
    Link: ( { href, children, ...rest }: { href: string; children: React.ReactNode } ) => (
        <a href={ href } { ...rest }>
            { children }
        </a>
    ),
} ) );

vi.mock( '@/actions/App/Http/Controllers/ItemShortController', () => ( {
    logs: ( id: number ) => ( { url: `/items/${ id }/logs` } ),
    edit: ( id: number ) => ( { url: `/items/${ id }/edit` } ),
} ) );

vi.mock( '@/components/copy-button', () => ( {
    CopyButton: ( { label }: { label: string } ) => <button type="button">{ label }</button>,
} ) );

type Props = ComponentProps<typeof ItemDetailModal>;

const master = {
    id: 1,
    original_name: 'Sistem Akademik',
    original_url: 'https://akademik.example.ac.id/api',
} as MasterUrl;

const item: ItemShort = {
    id: 42,
    master_url_id: 1,
    short_name: 'Sistem Magang',
    short_url: 'magang',
    short_token: 'secret-token',
    allow_method: null,
    allow_endpoints: null,
    expired_at: null,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
};

const gatewayUrl = `${ window.location.origin }/magang`;

function renderModal ( props: Partial<Props> = {} )
{
    const onClose = vi.fn();
    const { container } = render( <ItemDetailModal item={ item } master={ master } open onClose={ onClose } { ...props } /> );

    return { onClose, container };
}

describe( 'ItemDetailModal', () =>
{
    describe( 'rendering', () =>
    {
        it( 'renders nothing when item is null', () =>
        {
            const { container } = renderModal( { item: null } );

            expect( container ).toBeEmptyDOMElement();
            expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
        } );

        it( 'renders nothing when master is null', () =>
        {
            const { container } = renderModal( { master: null } );

            expect( container ).toBeEmptyDOMElement();
            expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
        } );

        it( 'renders nothing when closed', () =>
        {
            renderModal( { open: false } );

            expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
        } );

        it( 'shows the title and item name', () =>
        {
            renderModal();

            expect( screen.getByRole( 'dialog' ) ).toBeInTheDocument();
            expect( screen.getByText( 'Detail Short URL Item' ) ).toBeInTheDocument();
            expect( screen.getByText( 'Sistem Magang' ) ).toBeInTheDocument();
        } );

        it( 'shows the master name and original url', () =>
        {
            renderModal();

            expect( screen.getByText( 'Sistem Akademik' ) ).toBeInTheDocument();
            expect( screen.getByText( 'https://akademik.example.ac.id/api' ) ).toBeInTheDocument();
        } );
    } );

    describe( 'status', () =>
    {
        it( 'shows Active when there is no expiry', () =>
        {
            renderModal();

            expect( screen.getByText( 'Active' ) ).toBeInTheDocument();
            expect( screen.queryByText( 'Expired' ) ).not.toBeInTheDocument();
        } );

        it( 'shows Active when the expiry is in the future', () =>
        {
            renderModal( { item: { ...item, expired_at: '2999-01-01T00:00:00Z' } } );

            expect( screen.getByText( 'Active' ) ).toBeInTheDocument();
            expect( screen.queryByText( 'Expired' ) ).not.toBeInTheDocument();
        } );

        it( 'shows Expired when the expiry is in the past', () =>
        {
            renderModal( { item: { ...item, expired_at: '2000-01-01T00:00:00Z' } } );

            expect( screen.getByText( 'Expired' ) ).toBeInTheDocument();
            expect( screen.queryByText( 'Active' ) ).not.toBeInTheDocument();
        } );
    } );

    describe( 'allowed methods', () =>
    {
        it( 'shows SEMUA (ALL) when none are set', () =>
        {
            renderModal();

            expect( screen.getByText( 'SEMUA (ALL)' ) ).toBeInTheDocument();
        } );

        it( 'shows SEMUA (ALL) when the list is empty', () =>
        {
            renderModal( { item: { ...item, allow_method: [] } } );

            expect( screen.getByText( 'SEMUA (ALL)' ) ).toBeInTheDocument();
        } );

        it( 'lists each allowed method', () =>
        {
            renderModal( { item: { ...item, allow_method: [ 'GET', 'POST' ] } } );

            expect( screen.getByText( 'GET' ) ).toBeInTheDocument();
            expect( screen.getByText( 'POST' ) ).toBeInTheDocument();
            expect( screen.queryByText( 'SEMUA (ALL)' ) ).not.toBeInTheDocument();
        } );
    } );

    describe( 'allowed endpoints', () =>
    {
        it( 'shows SEMUA SUB-PATH (ALL) when none are set', () =>
        {
            renderModal();

            expect( screen.getByText( 'SEMUA SUB-PATH (ALL)' ) ).toBeInTheDocument();
        } );

        it( 'shows SEMUA SUB-PATH (ALL) when the list is empty', () =>
        {
            renderModal( { item: { ...item, allow_endpoints: [] } } );

            expect( screen.getByText( 'SEMUA SUB-PATH (ALL)' ) ).toBeInTheDocument();
        } );

        it( 'lists each endpoint with a leading slash', () =>
        {
            renderModal( { item: { ...item, allow_endpoints: [ 'users', 'reports/daily' ] } } );

            expect( screen.getByText( '/users' ) ).toBeInTheDocument();
            expect( screen.getByText( '/reports/daily' ) ).toBeInTheDocument();
            expect( screen.queryByText( 'SEMUA SUB-PATH (ALL)' ) ).not.toBeInTheDocument();
        } );
    } );

    describe( 'gateway, token and cURL', () =>
    {
        it( 'shows the gateway url with an external link', () =>
        {
            renderModal();

            expect( screen.getByText( gatewayUrl ) ).toBeInTheDocument();

            const link = screen.getByTitle( 'Buka' );
            expect( link ).toHaveAttribute( 'href', gatewayUrl );
            expect( link ).toHaveAttribute( 'target', '_blank' );
            expect( link ).toHaveAttribute( 'rel', 'noopener noreferrer' );
        } );

        it( 'shows the client token', () =>
        {
            renderModal();

            expect( screen.getByText( 'secret-token' ) ).toBeInTheDocument();
        } );

        it( 'builds the cURL sample from the gateway url and token', () =>
        {
            renderModal();

            const pre = screen.getByText( /curl -X GET/ );
            expect( pre.textContent ).toBe( `curl -X GET "${ gatewayUrl }" \\\n  -H "Authorization: Bearer secret-token"` );
        } );

        it( 'renders the three copy buttons', () =>
        {
            renderModal();

            expect( screen.getByRole( 'button', { name: 'Salin URL' } ) ).toBeInTheDocument();
            expect( screen.getByRole( 'button', { name: 'Salin Token' } ) ).toBeInTheDocument();
            expect( screen.getByRole( 'button', { name: 'Salin cURL' } ) ).toBeInTheDocument();
        } );
    } );

    describe( 'dates', () =>
    {
        it( 'shows "Tidak ada batas waktu" without an expiry', () =>
        {
            renderModal();

            expect( screen.getByText( 'Tidak ada batas waktu' ) ).toBeInTheDocument();
        } );

        it( 'formats the expiry and creation dates in id-ID', () =>
        {
            const expiredAt = '2999-06-15T10:30:00Z';
            renderModal( { item: { ...item, expired_at: expiredAt } } );

            expect( screen.getByText( new Date( expiredAt ).toLocaleString( 'id-ID' ) ) ).toBeInTheDocument();
            expect( screen.getByText( new Date( item.created_at ).toLocaleString( 'id-ID' ) ) ).toBeInTheDocument();
            expect( screen.queryByText( 'Tidak ada batas waktu' ) ).not.toBeInTheDocument();
        } );

        it( 'highlights an expired expiry date', () =>
        {
            const past = '2000-06-15T10:30:00Z';
            renderModal( { item: { ...item, expired_at: past } } );

            expect( screen.getByText( new Date( past ).toLocaleString( 'id-ID' ) ) ).toHaveClass( 'text-destructive' );
        } );

        it( 'does not highlight a future expiry', () =>
        {
            const future = '2999-06-15T10:30:00Z';
            renderModal( { item: { ...item, expired_at: future } } );

            expect( screen.getByText( new Date( future ).toLocaleString( 'id-ID' ) ) ).not.toHaveClass( 'text-destructive' );
        } );
    } );

    describe( 'footer', () =>
    {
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

        it( 'links to the logs and edit pages', () =>
        {
            renderModal();

            expect( screen.getByRole( 'link', { name: /Riwayat Log/ } ) ).toHaveAttribute( 'href', '/items/42/logs' );
            expect( screen.getByRole( 'link', { name: /Edit Item/ } ) ).toHaveAttribute( 'href', '/items/42/edit' );
        } );
    } );
} );