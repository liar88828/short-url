import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { PaginatedData } from '@/types';
import type { ShortUrl } from '@/pages/short-urls/detail-modal';
import ShortUrlIndex from '@/pages/short-urls/index';

const routerDelete = vi.fn();

vi.mock('@inertiajs/react', () => ({
    Head: ({ title }: { title: string }) => <title>{title}</title>,
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
    router: { delete: (...args: unknown[]) => routerDelete(...args) },
}));

vi.mock('@/actions/App/Http/Controllers/MasterUrlController', () => ({
    index: () => ({ url: '/master-urls' }),
    create: () => ({ url: '/master-urls/create' }),
    edit: (id: number) => ({ url: `/master-urls/${id}/edit` }),
    destroy: (id: number) => ({ url: `/master-urls/${id}` }),
}));

vi.mock('@/routes', () => ({
    dashboard: () => '/dashboard',
}));

vi.mock('@/pages/short-urls/detail-modal', () => ({
    DetailModal: ({ shortUrl, open, onClose }: { shortUrl: ShortUrl | null; open: boolean; onClose: () => void }) =>
        open && shortUrl ? (
            <div role="dialog" aria-label="detail-modal">
                <span>Detail: {shortUrl.name}</span>
                <button onClick={onClose}>Tutup</button>
            </div>
        ) : null,
}));

const FUTURE = '2999-01-01T00:00:00Z';
const PAST = '2000-01-01T00:00:00Z';

function makeShortUrl(overrides: Partial<ShortUrl> = {}): ShortUrl {
    return {
        id: 1,
        name: 'Sistem Magang',
        short_code: 'magang',
        original_url: 'https://example.com/magang',
        expired_at: null,
        created_at: '2024-01-01T00:00:00Z',
        ...overrides,
    };
}

function makePaginated(data: ShortUrl[], overrides: Partial<PaginatedData<ShortUrl>> = {}): PaginatedData<ShortUrl> {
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

describe('ShortUrlIndex', () => {
    beforeEach(() => {
        routerDelete.mockClear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('renders the page heading and the create link', () => {
        render(<ShortUrlIndex shortUrls={makePaginated([])} />);

        expect(screen.getByRole('heading', { level: 1, name: 'Short URLs' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Tambah Short URL/ })).toHaveAttribute('href', '/master-urls/create');
    });

    it('shows the empty state when there are no short urls', () => {
        render(<ShortUrlIndex shortUrls={makePaginated([])} />);

        expect(screen.getByText(/Belum ada Short URL/)).toBeInTheDocument();
    });

    it('renders a row for each short url', () => {
        const items = [
            makeShortUrl({
                id: 1,
                name: 'Sistem Magang',
                short_code: 'magang',
            }),
            makeShortUrl({
                id: 2,
                name: 'Sistem Rahasia',
                short_code: 'rahasia',
            }),
        ];

        render(<ShortUrlIndex shortUrls={makePaginated(items)} />);

        expect(screen.getByText('Sistem Magang')).toBeInTheDocument();
        expect(screen.getByText('Sistem Rahasia')).toBeInTheDocument();
        expect(screen.getByText('/magang')).toBeInTheDocument();
        expect(screen.getByText('/rahasia')).toBeInTheDocument();
        expect(screen.queryByText(/Belum ada Short URL/)).not.toBeInTheDocument();
    });

    it('marks a short url without expiry as Active and shows a dash', () => {
        render(<ShortUrlIndex shortUrls={makePaginated([makeShortUrl({ expired_at: null })])} />);

        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.queryByText('Expired')).not.toBeInTheDocument();
        expect(screen.getByText('—')).toBeInTheDocument();
    });

    it('marks a short url with a future expiry as Active', () => {
        render(<ShortUrlIndex shortUrls={makePaginated([makeShortUrl({ expired_at: FUTURE })])} />);

        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.queryByText('Expired')).not.toBeInTheDocument();
    });

    it('marks a short url with a past expiry as Expired', () => {
        render(<ShortUrlIndex shortUrls={makePaginated([makeShortUrl({ expired_at: PAST })])} />);

        expect(screen.getByText('Expired')).toBeInTheDocument();
        expect(screen.queryByText('Active')).not.toBeInTheDocument();
    });

    it('links the edit button to the edit route', () => {
        render(<ShortUrlIndex shortUrls={makePaginated([makeShortUrl({ id: 7 })])} />);

        const row = screen.getByText('Sistem Magang').closest('tr') as HTMLElement;
        const links = within(row).getAllByRole('link');

        expect(links.some((link) => link.getAttribute('href') === '/master-urls/7/edit')).toBe(true);
    });

    it('opens the detail modal when the view button is clicked and closes it again', async () => {
        const user = userEvent.setup();
        render(<ShortUrlIndex shortUrls={makePaginated([makeShortUrl({ name: 'Sistem Magang' })])} />);

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

        await user.click(screen.getByTitle('Lihat detail'));
        expect(screen.getByRole('dialog', { name: 'detail-modal' })).toHaveTextContent('Detail: Sistem Magang');

        await user.click(screen.getByRole('button', { name: 'Tutup' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('deletes a short url after the user confirms', async () => {
        const user = userEvent.setup();
        const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
        render(<ShortUrlIndex shortUrls={makePaginated([makeShortUrl({ id: 5 })])} />);

        const row = screen.getByText('Sistem Magang').closest('tr') as HTMLElement;
        const buttons = within(row).getAllByRole('button');
        await user.click(buttons[buttons.length - 1]);

        expect(confirmSpy).toHaveBeenCalledWith('Yakin ingin menghapus Short URL ini?');
        expect(routerDelete).toHaveBeenCalledWith('/master-urls/5');
    });

    it('does not delete when the user cancels the confirmation', async () => {
        const user = userEvent.setup();
        vi.spyOn(window, 'confirm').mockReturnValue(false);
        render(<ShortUrlIndex shortUrls={makePaginated([makeShortUrl({ id: 5 })])} />);

        const row = screen.getByText('Sistem Magang').closest('tr') as HTMLElement;
        const buttons = within(row).getAllByRole('button');
        await user.click(buttons[buttons.length - 1]);

        expect(routerDelete).not.toHaveBeenCalled();
    });

    it('hides pagination when there is only one page', () => {
        render(<ShortUrlIndex shortUrls={makePaginated([makeShortUrl()], { last_page: 1 })} />);

        expect(screen.queryByText(/Menampilkan/)).not.toBeInTheDocument();
    });

    it('shows pagination info and only the available prev/next links', () => {
        render(
            <ShortUrlIndex
                shortUrls={makePaginated([makeShortUrl()], {
                    last_page: 3,
                    from: 11,
                    to: 20,
                    total: 25,
                    prev_page_url: '/short-urls?page=1',
                    next_page_url: null,
                })}
            />,
        );

        expect(screen.getByText(/Menampilkan 11–20 dari 25 data/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Sebelumnya/ })).toHaveAttribute('href', '/short-urls?page=1');
        expect(screen.queryByRole('link', { name: /Berikutnya/ })).not.toBeInTheDocument();
    });

    it('shows the next link when a next page exists', () => {
        render(
            <ShortUrlIndex
                shortUrls={makePaginated([makeShortUrl()], {
                    last_page: 2,
                    next_page_url: '/short-urls?page=2',
                })}
            />,
        );

        expect(screen.getByRole('link', { name: /Berikutnya/ })).toHaveAttribute('href', '/short-urls?page=2');
        expect(screen.queryByRole('link', { name: /Sebelumnya/ })).not.toBeInTheDocument();
    });
});
