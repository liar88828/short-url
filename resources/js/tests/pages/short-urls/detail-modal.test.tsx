import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DetailModal, type ShortUrl } from '@/pages/short-urls/detail-modal';

vi.mock( '@inertiajs/react', () => ( {
    Link: ( { href, children, ...rest }: { href: string; children: React.ReactNode } ) => (
        <a href={ href } { ...rest }>
            { children }
        </a>
    ),
} ) );

vi.mock( '@/actions/App/Http/Controllers/MasterUrlController', () => ( {
    edit: ( id: number ) => ( { url: `/master-urls/${ id }/edit` } ),
} ) );

type Props = ComponentProps<typeof DetailModal>;

const FUTURE = '2999-06-15T10:30:00Z';
const PAST = '2000-06-15T10:30:00Z';

const shortUrl: ShortUrl = {
    id: 7,
    name: 'Sistem Magang',
    short_code: 'magang',
    original_url: 'https://example.com/magang',
    expired_at: null,
    created_at: '2024-01-01T00:00:00Z',
};

function formatDate ( iso: string )
{
    return new Date( iso ).toLocaleDateString( 'id-ID', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    } );
}

function renderModal ( props: Partial<Props> = {} )
{
    const onClose = vi.fn();
    const { container } = render( <DetailModal shortUrl={ shortUrl } open onClose={ onClose } { ...props } /> );

    return { onClose, container };
}

describe( 'DetailModal', () =>
{
    describe( 'rendering', () =>
    {
        it( 'renders nothing when shortUrl is null', () =>
        {
            const { container } = renderModal( { shortUrl: null } );

            expect( container ).toBeEmptyDOMElement();
            expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
        } );

        it( 'renders nothing when closed', () =>
        {
            renderModal( { open: false } );

            expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
        } );

        it( 'shows the title and the name in the description and the Nama section', () =>
        {
            renderModal();

            expect( screen.getByRole( 'dialog' ) ).toBeInTheDocument();
            expect( screen.getByText( 'Detail Short URL' ) ).toBeInTheDocument();
            expect( screen.getAllByText( 'Sistem Magang' ) ).toHaveLength( 2 );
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
            renderModal( { shortUrl: { ...shortUrl, expired_at: FUTURE } } );

            expect( screen.getByText( 'Active' ) ).toBeInTheDocument();
            expect( screen.queryByText( 'Expired' ) ).not.toBeInTheDocument();
        } );

        it( 'shows Expired when the expiry is in the past', () =>
        {
            renderModal( { shortUrl: { ...shortUrl, expired_at: PAST } } );

            expect( screen.getByText( 'Expired' ) ).toBeInTheDocument();
            expect( screen.queryByText( 'Active' ) ).not.toBeInTheDocument();
        } );
    } );

    describe( 'links', () =>
    {
        it( 'shows the short code and links to the short url in a new tab', () =>
        {
            renderModal();

            expect( screen.getByText( '/magang' ) ).toBeInTheDocument();

            const link = screen.getByTitle( 'Buka di tab baru' );
            expect( link ).toHaveAttribute( 'href', `${ window.location.origin }/magang` );
            expect( link ).toHaveAttribute( 'target', '_blank' );
            expect( link ).toHaveAttribute( 'rel', 'noopener noreferrer' );
        } );

        it( 'shows the original url and links to it in a new tab', () =>
        {
            renderModal();

            expect( screen.getByText( 'https://example.com/magang' ) ).toHaveAttribute( 'title', 'https://example.com/magang' );

            const link = screen.getByTitle( 'Buka URL asli' );
            expect( link ).toHaveAttribute( 'href', 'https://example.com/magang' );
            expect( link ).toHaveAttribute( 'target', '_blank' );
            expect( link ).toHaveAttribute( 'rel', 'noopener noreferrer' );
        } );
    } );

    describe( 'dates', () =>
    {
        it( 'shows "Tidak ada batas waktu" without an expiry', () =>
        {
            renderModal();

            expect( screen.getByText( 'Tidak ada batas waktu' ) ).toBeInTheDocument();
        } );

        it( 'formats a future expiry without the expired suffix or highlight', () =>
        {
            renderModal( { shortUrl: { ...shortUrl, expired_at: FUTURE } } );

            const expiry = screen.getByText( formatDate( FUTURE ) );
            expect( expiry ).not.toHaveClass( 'text-destructive' );
            expect( screen.queryByText( /Sudah kadaluarsa/ ) ).not.toBeInTheDocument();
            expect( screen.queryByText( 'Tidak ada batas waktu' ) ).not.toBeInTheDocument();
        } );

        it( 'highlights a past expiry and appends the expired suffix', () =>
        {
            renderModal( { shortUrl: { ...shortUrl, expired_at: PAST } } );

            const expiry = screen.getByText( `${ formatDate( PAST ) } (Sudah kadaluarsa)` );
            expect( expiry ).toHaveClass( 'text-destructive' );
        } );

        it( 'formats the creation date', () =>
        {
            renderModal();

            expect( screen.getByText( formatDate( shortUrl.created_at ) ) ).toBeInTheDocument();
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

        it( 'links Edit to the edit route', () =>
        {
            renderModal();

            expect( screen.getByRole( 'link', { name: /Edit/ } ) ).toHaveAttribute( 'href', '/master-urls/7/edit' );
        } );
    } );
} );