import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MasterUrlIndex from '@/pages/master-urls/index';
import type { ItemShort, MasterUrl, PaginatedData } from '@/types';

const deleteItem = vi.fn();
const deleteMaster = vi.fn();

vi.mock( '@inertiajs/react', () => ( {
    Head: ( { title }: { title: string } ) => <title>{ title }</title>,
    Link: ( { href, children, ...rest }: { href: string; children: React.ReactNode } ) => (
        <a href={ href } { ...rest }>
            { children }
        </a>
    ),
} ) );

vi.mock( '@/actions/App/Http/Controllers/MasterUrlController', () => ( {
    index: () => ( { url: '/master-urls' } ),
    create: () => ( { url: '/master-urls/create' } ),
    edit: ( id: number ) => ( { url: `/master-urls/${ id }/edit` } ),
} ) );

vi.mock( '@/actions/App/Http/Controllers/ItemShortController', () => ( {
    create: () => ( { url: '/items/create' } ),
    edit: ( id: number ) => ( { url: `/items/${ id }/edit` } ),
    logs: ( id: number ) => ( { url: `/items/${ id }/logs` } ),
    schemas: ( id: number ) => ( { url: `/items/${ id }/schemas` } ),
} ) );

vi.mock( '@/routes', () => ( {
    dashboard: () => '/dashboard',
} ) );

vi.mock( '@/components/copy-button', () => ( {
    CopyButton: ( { text, label }: { text: string; label: string } ) => (
        <button type="button" data-text={ text }>
            { label }
        </button>
    ),
} ) );

vi.mock( '@/hooks/use-item-short', async ( importOriginal ) => ( {
    ...( await importOriginal<typeof import( '@/hooks/use-item-short' )>() ),
    useItemShort: () => ( { deleteItem } ),
} ) );

vi.mock( '@/hooks/use-master-url', () => ( {
    useMasterUrl: () => ( { deleteMaster } ),
} ) );

vi.mock( '@/pages/master-urls/item-detail-modal', () => ( {
    ItemDetailModal: ( {
        item,
        master,
        open,
        onClose,
    }: {
        item: ItemShort | null;
        master: MasterUrl | null;
        open: boolean;
        onClose: () => void;
    } ) =>
        open && item && master ? (
            <div role="dialog" aria-label="detail-modal">
                <span>
                    Detail: { item.short_name } @ { master.original_name }
                </span>
                <button onClick={ onClose }>Tutup Detail</button>
            </div>
        ) : null,
} ) );

vi.mock( '@/pages/master-urls/allowed-endpoints-modal', () => ( {
    AllowedEndpointsModal: ( {
        item,
        open,
        onClose,
    }: {
        item: ItemShort | null;
        open: boolean;
        onClose: () => void;
    } ) =>
        open && item ? (
            <div role="dialog" aria-label="endpoints-modal">
                <span>Endpoints: { item.short_name }</span>
                <button onClick={ onClose }>Tutup Endpoints</button>
            </div>
        ) : null,
} ) );

const FUTURE = '2999-06-15T10:30:00Z';
const PAST = '2000-06-15T10:30:00Z';

function makeItem ( overrides: Partial<ItemShort> = {} ): ItemShort
{
    return {
        id: 42,
        master_url_id: 5,
        short_name: 'Sistem Magang',
        short_url: 'magang',
        short_token: 'token',
        allow_method: null,
        allow_endpoints: null,
        expired_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        ...overrides,
    };
}

function makeMaster ( overrides: Partial<MasterUrl> = {} ): MasterUrl
{
    return {
        id: 5,
        original_name: 'Backend A',
        original_url: 'https://a.example.com/api',
        item_shorts: [ makeItem() ],
        ...overrides,
    } as MasterUrl;
}

function makePaginated (
    data: MasterUrl[],
    overrides: Partial<PaginatedData<MasterUrl>> = {},
): PaginatedData<MasterUrl>
{
    return {
        data,
        current_page: 1,
        last_page: 1,
        per_page: 10,
        total: data.length,
        from: data.length ? 1 : null,
        to: data.length || null,
        prev_page_url: null,
        next_page_url: null,
        links: [],
        ...overrides,
    };
}

function card ( name: string ): HTMLElement
{
    return screen.getByRole( 'heading', { level: 2, name } ).closest( 'div.rounded-xl' ) as HTMLElement;
}

function formatShort ( iso: string )
{
    return new Date( iso ).toLocaleDateString( 'id-ID', { day: '2-digit', month: 'short', year: 'numeric' } );
}

describe( 'MasterUrlIndex', () =>
{
    beforeEach( () =>
    {
        deleteItem.mockReset();
        deleteMaster.mockReset();
    } );

    describe( 'header', () =>
    {
        it( 'renders the heading and both create links', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            expect( screen.getByRole( 'heading', { level: 1, name: 'Master & Short URLs' } ) ).toBeInTheDocument();
            expect( screen.getByRole( 'link', { name: /Tambah Short Item/ } ) ).toHaveAttribute( 'href', '/items/create' );
            expect( screen.getByRole( 'link', { name: /Tambah Master URL/ } ) ).toHaveAttribute(
                'href',
                '/master-urls/create',
            );
        } );
    } );

    describe( 'empty state', () =>
    {
        it( 'shows the empty state with a create link', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [] ) } /> );

            expect( screen.getByText( 'Belum ada Master URL' ) ).toBeInTheDocument();
            expect( screen.getByRole( 'link', { name: /Buat Master URL Pertama/ } ) ).toHaveAttribute(
                'href',
                '/master-urls/create',
            );
            expect( screen.queryByRole( 'table' ) ).not.toBeInTheDocument();
        } );

        it( 'does not render pagination when there are no master urls', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [], { last_page: 3 } ) } /> );

            expect( screen.queryByText( /Menampilkan/ ) ).not.toBeInTheDocument();
        } );
    } );

    describe( 'master card', () =>
    {
        it( 'shows the master name, url and short url count', () =>
        {
            render(
                <MasterUrlIndex
                    masterUrls={ makePaginated( [
                        makeMaster( { item_shorts: [ makeItem( { id: 1 } ), makeItem( { id: 2, short_url: 'rahasia' } ) ] } ),
                    ] ) }
                />,
            );

            expect( screen.getByRole( 'heading', { level: 2, name: 'Backend A' } ) ).toBeInTheDocument();
            expect( screen.getByText( 'https://a.example.com/api' ) ).toBeInTheDocument();
            expect( screen.getByText( '2 Short URLs' ) ).toBeInTheDocument();
        } );

        it( 'uses the singular label for one item', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            expect( screen.getByText( '1 Short URL' ) ).toBeInTheDocument();
        } );

        it( 'treats missing item_shorts as empty', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster( { item_shorts: undefined } ) ] ) } /> );

            expect( screen.getByText( '0 Short URLs' ) ).toBeInTheDocument();
            expect( screen.getByText( /Belum ada short URL item untuk master ini/ ) ).toBeInTheDocument();
        } );

        it( 'links Tambah Item and edit with the master id', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            const links = within( card( 'Backend A' ) ).getAllByRole( 'link' );
            const hrefs = links.map( ( link ) => link.getAttribute( 'href' ) );

            expect( within( card( 'Backend A' ) ).getByRole( 'link', { name: /Tambah Item/ } ) ).toHaveAttribute(
                'href',
                '/items/create?master_url_id=5',
            );
            expect( hrefs ).toContain( '/master-urls/5/edit' );
        } );

        it( 'deletes the master from its header', async () =>
        {
            const user = userEvent.setup();
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            await user.click( within( card( 'Backend A' ) ).getAllByRole( 'button' )[ 0 ] );

            expect( deleteMaster ).toHaveBeenCalledWith( 5 );
        } );

        it( 'shows the empty items row with a create link for that master', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster( { item_shorts: [] } ) ] ) } /> );

            expect( screen.getByRole( 'link', { name: 'Buat sekarang' } ) ).toHaveAttribute(
                'href',
                '/items/create?master_url_id=5',
            );
        } );

        it( 'renders one card per master and targets the right one', async () =>
        {
            const user = userEvent.setup();
            render(
                <MasterUrlIndex
                    masterUrls={ makePaginated( [
                        makeMaster( { id: 5, original_name: 'Backend A' } ),
                        makeMaster( { id: 6, original_name: 'Backend B', item_shorts: [] } ),
                    ] ) }
                />,
            );

            expect( screen.getAllByRole( 'heading', { level: 2 } ) ).toHaveLength( 2 );

            await user.click( within( card( 'Backend B' ) ).getAllByRole( 'button' )[ 0 ] );

            expect( deleteMaster ).toHaveBeenCalledWith( 6 );
        } );
    } );

    describe( 'item row', () =>
    {
        it( 'shows the name, short code and copy button with the gateway url', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            expect( screen.getByText( 'Sistem Magang' ) ).toBeInTheDocument();
            expect( screen.getByText( '/magang' ) ).toBeInTheDocument();
            expect( screen.getByRole( 'button', { name: 'Salin URL' } ) ).toHaveAttribute(
                'data-text',
                `${ window.location.origin }/magang`,
            );
        } );

        it( 'shows ALL when no methods are set', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            expect( screen.getByText( 'ALL' ) ).toBeInTheDocument();
        } );

        it( 'lists each allowed method', () =>
        {
            render(
                <MasterUrlIndex
                    masterUrls={ makePaginated( [
                        makeMaster( { item_shorts: [ makeItem( { allow_method: [ 'GET', 'POST' ] } ) ] } ),
                    ] ) }
                />,
            );

            expect( screen.getByText( 'GET' ) ).toBeInTheDocument();
            expect( screen.getByText( 'POST' ) ).toBeInTheDocument();
            expect( screen.queryByText( 'ALL' ) ).not.toBeInTheDocument();
        } );

        it( 'shows All Endpoints when there is no whitelist', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            expect( screen.getByText( 'All Endpoints' ) ).toBeInTheDocument();
        } );

        it( 'shows the whitelist size when endpoints are restricted', () =>
        {
            render(
                <MasterUrlIndex
                    masterUrls={ makePaginated( [
                        makeMaster( { item_shorts: [ makeItem( { allow_endpoints: [ 'users', 'reports' ] } ) ] } ),
                    ] ) }
                />,
            );

            expect( screen.getByText( '2 Endpoints' ) ).toBeInTheDocument();
            expect( screen.queryByText( 'All Endpoints' ) ).not.toBeInTheDocument();
        } );

        it( 'shows Active and a dash when there is no expiry', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            expect( screen.getByText( 'Active' ) ).toBeInTheDocument();
            expect( screen.getByText( '—' ) ).toBeInTheDocument();
        } );

        it( 'shows Active and the formatted date for a future expiry', () =>
        {
            render(
                <MasterUrlIndex
                    masterUrls={ makePaginated( [ makeMaster( { item_shorts: [ makeItem( { expired_at: FUTURE } ) ] } ) ] ) }
                />,
            );

            expect( screen.getByText( 'Active' ) ).toBeInTheDocument();
            expect( screen.getByText( formatShort( FUTURE ) ) ).toBeInTheDocument();
        } );

        it( 'shows Expired and the formatted date for a past expiry', () =>
        {
            render(
                <MasterUrlIndex
                    masterUrls={ makePaginated( [ makeMaster( { item_shorts: [ makeItem( { expired_at: PAST } ) ] } ) ] ) }
                />,
            );

            expect( screen.getByText( 'Expired' ) ).toBeInTheDocument();
            expect( screen.queryByText( 'Active' ) ).not.toBeInTheDocument();
            expect( screen.getByText( formatShort( PAST ) ) ).toBeInTheDocument();
        } );
    } );

    describe( 'item actions', () =>
    {
        it( 'links schemas, logs and edit with the item id', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            expect( screen.getByTitle( 'Kelola Schema & Mock API' ) ).toHaveAttribute( 'href', '/items/42/schemas' );
            expect( screen.getByTitle( 'Riwayat log & payload' ) ).toHaveAttribute( 'href', '/items/42/logs' );
            expect( screen.getByTitle( 'Edit item' ) ).toHaveAttribute( 'href', '/items/42/edit' );
        } );

        it( 'deletes the item', async () =>
        {
            const user = userEvent.setup();
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            await user.click( screen.getByTitle( 'Hapus item' ) );

            expect( deleteItem ).toHaveBeenCalledWith( 42 );
        } );

        it( 'opens and closes the detail modal with the item and its master', async () =>
        {
            const user = userEvent.setup();
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();

            await user.click( screen.getByTitle( 'Lihat detail & cURL' ) );
            expect( screen.getByRole( 'dialog', { name: 'detail-modal' } ) ).toHaveTextContent(
                'Detail: Sistem Magang @ Backend A',
            );

            await user.click( screen.getByRole( 'button', { name: 'Tutup Detail' } ) );
            expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
        } );

        it( 'opens the endpoints modal from the shield button and closes it', async () =>
        {
            const user = userEvent.setup();
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            await user.click( screen.getByTitle( 'Kelola Allowed Endpoints (Whitelist Sub-Paths)' ) );
            expect( screen.getByRole( 'dialog', { name: 'endpoints-modal' } ) ).toHaveTextContent(
                'Endpoints: Sistem Magang',
            );

            await user.click( screen.getByRole( 'button', { name: 'Tutup Endpoints' } ) );
            expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
        } );

        it( 'opens the endpoints modal from the "All Endpoints" badge', async () =>
        {
            const user = userEvent.setup();
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ] ) } /> );

            await user.click( screen.getByText( 'All Endpoints' ) );

            expect( screen.getByRole( 'dialog', { name: 'endpoints-modal' } ) ).toBeInTheDocument();
        } );

        it( 'opens the endpoints modal from the restricted badge', async () =>
        {
            const user = userEvent.setup();
            render(
                <MasterUrlIndex
                    masterUrls={ makePaginated( [
                        makeMaster( { item_shorts: [ makeItem( { allow_endpoints: [ 'users' ] } ) ] } ),
                    ] ) }
                />,
            );

            await user.click( screen.getByText( '1 Endpoints' ) );

            expect( screen.getByRole( 'dialog', { name: 'endpoints-modal' } ) ).toBeInTheDocument();
        } );
    } );

    describe( 'pagination', () =>
    {
        it( 'hides pagination when there is only one page', () =>
        {
            render( <MasterUrlIndex masterUrls={ makePaginated( [ makeMaster() ], { last_page: 1 } ) } /> );

            expect( screen.queryByText( /Menampilkan/ ) ).not.toBeInTheDocument();
        } );

        it( 'shows pagination info and only the available prev link', () =>
        {
            render(
                <MasterUrlIndex
                    masterUrls={ makePaginated( [ makeMaster() ], {
                        last_page: 3,
                        from: 11,
                        to: 20,
                        total: 25,
                        prev_page_url: '/master-urls?page=1',
                        next_page_url: null,
                    } ) }
                />,
            );

            expect( screen.getByText( /Menampilkan 11–20 dari 25 Master URL/ ) ).toBeInTheDocument();
            expect( screen.getByRole( 'link', { name: /Sebelumnya/ } ) ).toHaveAttribute( 'href', '/master-urls?page=1' );
            expect( screen.queryByRole( 'link', { name: /Berikutnya/ } ) ).not.toBeInTheDocument();
        } );

        it( 'shows only the next link when a next page exists', () =>
        {
            render(
                <MasterUrlIndex
                    masterUrls={ makePaginated( [ makeMaster() ], {
                        last_page: 2,
                        next_page_url: '/master-urls?page=2',
                    } ) }
                />,
            );

            expect( screen.getByRole( 'link', { name: /Berikutnya/ } ) ).toHaveAttribute( 'href', '/master-urls?page=2' );
            expect( screen.queryByRole( 'link', { name: /Sebelumnya/ } ) ).not.toBeInTheDocument();
        } );
    } );
} );