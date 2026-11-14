import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { ReactNode } from 'react';
import type { ItemShort, PaginatedData, SchemaPayload } from '@/types';
import SchemasIndex from '@/pages/schemas/index';

const { routerMock, toastMock } = vi.hoisted(() => ({
    routerMock: {
        post: vi.fn(),
        patch: vi.fn(),
        get: vi.fn(),
        delete: vi.fn(),
    },
    toastMock: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@inertiajs/react', () => ({
    Head: ({ title }: { title: string }) => <title>{title}</title>,
    Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
    router: routerMock,
}));

vi.mock('@/actions/App/Http/Controllers/SchemaPayloadController', () => ({
    index: () => ({ url: '/schemas' }),
    destroy: (id: number) => ({ url: `/schemas/${id}` }),
    toggleMock: (id: number) => ({ url: `/schemas/${id}/toggle-mock` }),
}));
vi.mock('@/actions/App/Http/Controllers/ItemShortController', () => ({
    schemas: (id: number) => ({ url: `/item-shorts/${id}/schemas` }),
    logs: (id: number) => ({ url: `/item-shorts/${id}/logs` }),
}));
vi.mock('@/routes', () => ({ sandbox: () => ({ url: '/sandbox' }) }));
vi.mock('sonner', () => ({ toast: toastMock }));
vi.mock('@/components/copy-button', () => ({
    CopyButton: ({ text }: { text: string }) => <button data-testid="copy" data-text={text} />,
}));
vi.mock('@/components/pagination', () => ({
    Pagination: ({ itemName }: { itemName: string }) => <div data-testid="pagination">{itemName}</div>,
}));
vi.mock('@/pages/schemas/schema-payload-modal', () => ({
    SchemaPayloadModal: ({ itemShort, editingSchema }: { itemShort: ItemShort; editingSchema: SchemaPayload | null }) => (
        <div data-testid="schema-modal" data-item={itemShort.id} data-editing={editingSchema?.id ?? ''} />
    ),
}));
vi.mock('@/pages/item-shorts/log-detail-modal', () => ({
    LogDetailModal: () => null,
}));
vi.mock('@/pages/sandbox/sandbox-generate-schema-modal', () => ({
    default: () => null,
    getMethodColor: () => 'method-color',
}));
vi.mock('@/components/ui/select', () => ({
    Select: ({ value, onValueChange, children }: { value: string; onValueChange: (v: string) => void; children: ReactNode }) => (
        <select value={value} onChange={(e) => onValueChange(e.target.value)}>
            {children}
        </select>
    ),
    SelectTrigger: ({ children }: { children?: ReactNode }) => <>{children}</>,
    SelectValue: () => null,
    SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
    SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));

const makeItemShort = (overrides: Partial<ItemShort> = {}): ItemShort =>
    ({
        id: 1,
        master_url_id: 1,
        short_name: 'Main API',
        short_url: 'main',
        short_token: 'tok',
        allow_method: 'GET',
        allow_endpoints: null,
        expired_at: null,
        created_at: '',
        updated_at: '',
        ...overrides,
    }) as ItemShort;

const makeSchema = (overrides: Partial<SchemaPayload> = {}): SchemaPayload =>
    ({
        id: 10,
        item_short_id: 1,
        sub_path: 'users',
        http_method: 'GET',
        response_schema: { type: 'object' },
        mock_response: null,
        mock_faker: null,
        mock_status_code: 200,
        mock_enabled: false,
        is_mock_enabled: false,
        use_faker: false,
        validated_at: null,
        label: 'Users list',
        notes: null,
        access_logs_count: 4,
        created_at: '',
        updated_at: '',
        ...overrides,
    }) as SchemaPayload;

const makePaginated = (data: SchemaPayload[]): PaginatedData<SchemaPayload> =>
    ({
        data,
        current_page: 1,
        last_page: 1,
        per_page: 15,
        total: data.length,
        from: 1,
        to: data.length,
        links: [],
    }) as unknown as PaginatedData<SchemaPayload>;

const baseFilters = {
    search: '',
    method: '',
    item_short_id: '',
    status: '',
};
const baseStats = { total: 4, validated: 2, total_hits: 1234 };

const setup = (
    props: Partial<{
        schemas: SchemaPayload[];
        itemShorts: ItemShort[];
        filters: typeof baseFilters;
        stats: typeof baseStats;
    }> = {},
) =>
    render(
        <SchemasIndex
            schemas={makePaginated(props.schemas ?? [makeSchema()])}
            itemShorts={props.itemShorts ?? [makeItemShort()]}
            filters={props.filters ?? baseFilters}
            stats={props.stats ?? baseStats}
        />,
    );

type PatchOptions = { onSuccess: () => void; onError: () => void };
const lastCall = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls[fn.mock.calls.length - 1];

describe('SchemasIndex page', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('header & stats', () => {
        it('renders heading, badge and sandbox link', () => {
            setup();
            expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Endpoint Schemas');
            expect(screen.getByText('Draft-07')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: /Buka Sandbox API/ })).toHaveAttribute('href', '/sandbox');
        });

        it('renders stats with percentages', () => {
            setup();
            expect(screen.getByText('1,234')).toBeInTheDocument();
            expect(screen.getByText('(50%)')).toBeInTheDocument();
        });

        it('omits percentages when total is 0', () => {
            setup({
                stats: {
                    total: 0,
                    validated: 0,
                    total_hits: 0,
                },
            });
            expect(screen.queryByText(/%\)/)).not.toBeInTheDocument();
        });
    });

    describe('create modal', () => {
        it('disables add button when there are no item shorts', () => {
            setup({ itemShorts: [] });
            expect(screen.getByRole('button', { name: /Tambah Schema Endpoint/ })).toBeDisabled();
        });

        it('opens modal with the first item short', async () => {
            const user = userEvent.setup();
            setup({ itemShorts: [makeItemShort({ id: 7 })], schemas: [] });
            expect(screen.queryByTestId('schema-modal')).not.toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: /Tambah Schema Endpoint/ }));
            const modal = screen.getByTestId('schema-modal');
            expect(modal).toHaveAttribute('data-item', '7');
            expect(modal).toHaveAttribute('data-editing', '');
        });

        it('opens modal from empty state button', async () => {
            const user = userEvent.setup();
            setup({ schemas: [] });
            await user.click(screen.getByRole('button', { name: /Tambah Schema Pertama/ }));
            expect(screen.getByTestId('schema-modal')).toBeInTheDocument();
        });
    });

    describe('empty state', () => {
        it('shows empty message', () => {
            setup({ schemas: [] });
            expect(screen.getByText('Belum ada schema payload terdaftar')).toBeInTheDocument();
        });

        it('hides first-schema button without item shorts', () => {
            setup({ schemas: [], itemShorts: [] });
            expect(screen.queryByRole('button', { name: /Tambah Schema Pertama/ })).not.toBeInTheDocument();
        });
    });

    describe('filters', () => {
        it('submits filters, sending empty values as undefined via debounce or form submit', async () => {
            const user = userEvent.setup();
            setup();
            await user.type(screen.getByPlaceholderText(/Cari sub path/), 'abc{enter}');
            expect(routerMock.get).toHaveBeenCalledWith(
                '/schemas',
                {
                    search: 'abc',
                    method: undefined,
                    item_short_id: undefined,
                    status: undefined,
                },
                { preserveState: true, replace: true },
            );
        });

        it('applies select filters automatically', async () => {
            const user = userEvent.setup();
            setup();
            const [methodSelect, shortSelect, statusSelect] = screen.getAllByRole('combobox');
            await user.selectOptions(methodSelect, 'POST');
            await user.selectOptions(shortSelect, '1');
            await user.selectOptions(statusSelect, 'validated');
            expect(routerMock.get).toHaveBeenCalledWith(
                '/schemas',
                {
                    search: undefined,
                    method: 'POST',
                    item_short_id: '1',
                    status: 'validated',
                },
                { preserveState: true, replace: true },
            );
        });

        it('hides Reset when no filter is set', () => {
            setup();
            expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument();
        });

        it('resets filters', async () => {
            const user = userEvent.setup();
            setup({ filters: { ...baseFilters, search: 'foo' } });
            const input = screen.getByPlaceholderText(/Cari sub path/);
            expect(input).toHaveValue('foo');
            await user.click(screen.getByRole('button', { name: 'Reset' }));
            expect(input).toHaveValue('');
            expect(routerMock.get).toHaveBeenCalledWith('/schemas', {}, { preserveState: true, replace: true });
        });
    });

    describe('rows', () => {
        it('renders endpoint, label, method, hits and copy url', () => {
            setup();
            expect(screen.getByRole('link', { name: /\/main\/users/ })).toHaveAttribute('href', '/item-shorts/1/schemas');
            expect(screen.getByText('Main API')).toBeInTheDocument();
            expect(screen.getByText('Users list')).toBeInTheDocument();
            expect(screen.getAllByText('GET').length).toBeGreaterThan(0);
            expect(screen.getByRole('link', { name: /4 hits/ })).toHaveAttribute('href', '/item-shorts/1/logs');
            expect(screen.getByTestId('copy')).toHaveAttribute('data-text', `${window.location.origin}/api/main/users`);
        });

        it('shows (root) for empty sub_path', () => {
            setup({ schemas: [makeSchema({ sub_path: '' })] });
            expect(screen.getByText('(root)')).toBeInTheDocument();
        });

        it('prefers embedded item_short over itemShorts lookup', () => {
            setup({
                schemas: [
                    makeSchema({
                        item_short: makeItemShort({ short_name: 'Embedded' }),
                    }),
                ],
            });
            expect(screen.getByText('Embedded')).toBeInTheDocument();
        });

        it('shows schema and validation status', () => {
            setup({
                schemas: [
                    makeSchema({
                        id: 1,
                        validated_at: '2026-01-01',
                        validator: {
                            name: 'Budi',
                        } as SchemaPayload['validator'],
                    }),
                    makeSchema({ id: 2, response_schema: null }),
                ],
            });
            expect(screen.getByText('JSON Schema Ready')).toBeInTheDocument();
            expect(screen.getByText('Tanpa Schema')).toBeInTheDocument();
            expect(screen.getAllByText('Terverifikasi').length).toBeGreaterThan(0);
            expect(screen.getByText('Budi')).toBeInTheDocument();
            expect(screen.getByText('Belum Diverifikasi')).toBeInTheDocument();
        });

        it('links to sandbox with query params', () => {
            setup();
            expect(screen.getByTitle('Test di Sandbox API').querySelector('a') ?? screen.getByTitle('Test di Sandbox API')).toBeTruthy();
            expect(document.querySelector('a[href="/sandbox?short_id=1&sub_path=users&method=GET"]')).toBeInTheDocument();
        });

        it('renders pagination', () => {
            setup();
            expect(screen.getByTestId('pagination')).toHaveTextContent('schema');
        });
    });

    describe('edit', () => {
        it('opens modal with editing schema', async () => {
            const user = userEvent.setup();
            setup({ schemas: [makeSchema({ id: 42 })] });
            await user.click(screen.getByTitle('Edit Schema'));
            const modal = screen.getByTestId('schema-modal');
            expect(modal).toHaveAttribute('data-editing', '42');
            expect(modal).toHaveAttribute('data-item', '1');
        });
    });

    describe('delete', () => {
        it('does nothing when not confirmed', async () => {
            const user = userEvent.setup();
            const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
            setup();
            await user.click(screen.getByTitle('Hapus Schema'));
            expect(confirmSpy).toHaveBeenCalledWith('Hapus skema payload untuk sub-path "/users" (GET)?');
            expect(routerMock.delete).not.toHaveBeenCalled();
        });

        it('deletes when confirmed and toasts on success', async () => {
            const user = userEvent.setup();
            vi.spyOn(window, 'confirm').mockReturnValue(true);
            setup();
            const button = screen.getByTitle('Hapus Schema');
            await user.click(button);
            const [url, options] = lastCall(routerMock.delete);
            expect(url).toBe('/schemas/10');
            expect(button).toBeDisabled();
            act(() => (options as PatchOptions).onSuccess());
            expect(toastMock.success).toHaveBeenCalledWith('Schema payload berhasil dihapus');
            expect(button).not.toBeDisabled();
        });

        it('toasts on error', async () => {
            const user = userEvent.setup();
            vi.spyOn(window, 'confirm').mockReturnValue(true);
            setup();
            await user.click(screen.getByTitle('Hapus Schema'));
            act(() => (lastCall(routerMock.delete)[1] as PatchOptions).onError());
            expect(toastMock.error).toHaveBeenCalledWith('Gagal menghapus schema payload');
        });
    });
});

void fireEvent;
void within;
