import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import Sandbox from '@/pages/sandbox/index';
import type { ItemShort } from '@/types';

const routerPatch = vi.fn();
const routerPost = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();
const toastInfo = vi.fn();
const fetchMock = vi.fn();

function makeState(overrides: Record<string, unknown> = {}) {
    return {
        selectedItemId: '',
        method: 'GET',
        shortCode: 'magang',
        subPath: '',
        token: '',
        requestBody: '',
        activeTab: 'headers',
        autoSaveSchema: true,
        savedSchemaInfo: null as { savedAt: Date } | null,
        loading: false,
        response: null,
        setSelectedItemId: vi.fn(),
        setMethod: vi.fn(),
        setShortCode: vi.fn(),
        setSubPath: vi.fn(),
        setToken: vi.fn(),
        setRequestBody: vi.fn(),
        setActiveTab: vi.fn(),
        setAutoSaveSchema: vi.fn(),
        setSavedSchemaInfo: vi.fn(),
        setLoading: vi.fn(),
        setResponse: vi.fn(),
        setItemShorts: vi.fn(),
        selectPreset: vi.fn(),
        selectEndpoint: vi.fn(),
        getSelectedItem: () => null as ItemShort | null,
        getCleanSubPath: () => '',
        getRequestUrlPath: () => '/magang',
        getFullRequestUrl: () => 'http://localhost/magang',
        getAvailableEndpoints: () => [] as unknown[],
        getActiveEndpointSchema: () => null as Record<string, unknown> | null,
        getSelectedEndpointValue: () => '',
        getCurlCommand: () => 'curl http://localhost/magang',
        ...overrides,
    };
}

let state = makeState();

vi.mock('@/stores/use-sandbox-store', () => ({
    useSandboxStore: () => state,
}));

vi.mock('@inertiajs/react', () => ({
    Head: ({ title }: { title: string }) => <title>{title}</title>,
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
    router: {
        patch: (...args: unknown[]) => routerPatch(...args),
        post: (...args: unknown[]) => routerPost(...args),
    },
}));

vi.mock('@/routes', () => ({
    dashboard: () => '/dashboard',
    sandbox: () => ({ url: '/sandbox' }),
}));

vi.mock('@/actions/App/Http/Controllers/ItemShortController', () => ({
    logs: (id: number) => ({ url: `/items/${id}/logs` }),
}));

vi.mock('@/actions/App/Http/Controllers/SchemaPayloadController', () => ({
    store: () => ({ url: '/schemas' }),
}));

vi.mock('@/lib/json-schema', () => ({
    inferJsonSchema: (value: unknown) => ({ inferred: true, from: value }),
}));

vi.mock('sonner', () => ({
    toast: {
        success: (...args: unknown[]) => toastSuccess(...args),
        error: (...args: unknown[]) => toastError(...args),
        info: (...args: unknown[]) => toastInfo(...args),
    },
}));

vi.mock('@/components/copy-button', () => ({
    CopyButton: ({ label }: { label: string }) => <button type="button">{label}</button>,
}));

// Select stub: exposes the callbacks as buttons so they can be driven from tests.
vi.mock('@/components/ui/select', () => ({
    Select: ({ value, onValueChange, children }: { value?: string; onValueChange?: (v: string) => void; children: React.ReactNode }) => {
        const isMethodSelect = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(value ?? '');

        return (
            <div data-testid={isMethodSelect ? 'method-select' : 'endpoint-select'} data-value={value}>
                {onValueChange && !isMethodSelect && (
                    <>
                        <button type="button" onClick={() => onValueChange('0')}>
                            pick-endpoint-0
                        </button>
                        <button type="button" onClick={() => onValueChange('1')}>
                            pick-endpoint-1
                        </button>
                        <button type="button" onClick={() => onValueChange('')}>
                            pick-endpoint-empty
                        </button>
                    </>
                )}
                {onValueChange && isMethodSelect && (
                    <button type="button" onClick={() => onValueChange('POST')}>
                        pick-method-post
                    </button>
                )}
                {children}
            </div>
        );
    },
    SelectTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    SelectValue: ({ placeholder }: { placeholder?: string }) => <span>{placeholder}</span>,
    SelectContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    SelectItem: ({ value, children }: { value: string; children: React.ReactNode }) => <div data-value={value}>{children}</div>,
}));

vi.mock('@/pages/sandbox/sandbox-endpoint-toolbar', () => ({
    SandboxEndpointToolbar: () => <div data-testid="toolbar" />,
}));

vi.mock('@/pages/sandbox/sandbox-request-tabs', () => ({
    SandboxRequestTabs: () => <div data-testid="request-tabs" />,
}));

vi.mock('@/pages/sandbox/sandbox-response-inspector', () => ({
    SandboxResponseInspector: ({ onOpenGenerateSchema }: { onOpenGenerateSchema: () => void }) => (
        <button type="button" onClick={onOpenGenerateSchema}>
            open-generate
        </button>
    ),
}));

vi.mock('@/pages/sandbox/sandbox-generate-schema-modal', () => ({
    default: ({ onOpenChange }: { onOpenChange: (v: boolean) => void }) => (
        <div role="dialog" aria-label="generate-modal">
            <button type="button" onClick={() => onOpenChange(false)}>
                close-generate
            </button>
        </div>
    ),
}));

const FUTURE = '2999-06-15T10:30:00Z';
const PAST = '2000-06-15T10:30:00Z';

const item = {
    id: 1,
    master_url_id: 5,
    short_name: 'Sistem Magang',
    short_url: 'magang',
    short_token: 'token',
    allow_method: null,
    allow_endpoints: null,
    expired_at: null,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    master_url: {
        id: 5,
        original_name: 'Backend A',
        original_url: 'https://a.example.com/api',
    },
} as unknown as ItemShort;

const schema = {
    id: 9,
    http_method: 'GET',
    sub_path: 'users',
    is_cache: false,
};

const endpoints = [
    {
        sub_path: '',
        method: 'GET',
        label: '',
    },
    {
        sub_path: 'users',
        method: 'POST',
        label: 'Users',
    },
    {
        sub_path: 'orders',
        method: 'GET',
        label: '',
    },
];

function renderPage(overrides: Record<string, unknown> = {}, itemShorts: ItemShort[] = [item]) {
    state = makeState(overrides);

    return render(<Sandbox itemShorts={itemShorts} />);
}

function mockFetch(status: number, body: string, { statusText = '', headers = {} }: { statusText?: string; headers?: Record<string, string> } = {}) {
    fetchMock.mockResolvedValue({
        status,
        statusText,
        ok: status >= 200 && status < 300,
        headers: {
            forEach: (cb: (value: string, key: string) => void) => Object.entries(headers).forEach(([key, value]) => cb(value, key)),
        },
        text: async () => body,
    });
}

function lastRequest(): {
    url: string;
    options: RequestInit & { headers: Record<string, string> };
} {
    const [url, options] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];

    return { url, options };
}

function lastPost() {
    const [url, data, options] = routerPost.mock.calls[routerPost.mock.calls.length - 1];

    return { url, data, options };
}

async function send(user: ReturnType<typeof userEvent.setup>, name: string | RegExp = 'Kirim') {
    await user.click(screen.getByRole('button', { name }));
    await waitFor(() => expect(state.setLoading).toHaveBeenLastCalledWith(false));
}

describe('Sandbox', () => {
    beforeEach(() => {
        routerPatch.mockReset();
        routerPost.mockReset();
        toastSuccess.mockReset();
        toastError.mockReset();
        toastInfo.mockReset();
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    describe('header', () => {
        it('renders the page title and heading', () => {
            renderPage();

            expect(document.querySelector('title')).toHaveTextContent('Sandbox API Tester');
            expect(
                screen.getByRole('heading', {
                    level: 1,
                    name: 'API Gateway Sandbox',
                }),
            ).toBeInTheDocument();
        });

        it('syncs the item shorts into the store on mount', () => {
            renderPage();

            expect(state.setItemShorts).toHaveBeenCalledWith([item]);
        });

        it('hides the preset selector when there are no item shorts', () => {
            renderPage({}, []);

            expect(screen.queryByLabelText('Pilih Short URL:')).not.toBeInTheDocument();
        });

        it('lists every item short as a preset option', () => {
            renderPage({ selectedItemId: '1' });

            expect(screen.getByRole('option', { name: '/magang — Sistem Magang' })).toBeInTheDocument();
        });

        it('calls selectPreset when a preset is chosen', async () => {
            const user = userEvent.setup();
            const other = {
                ...item,
                id: 2,
                short_url: 'rahasia',
                short_name: 'Sistem Rahasia',
            } as ItemShort;
            renderPage({ selectedItemId: '1' }, [item, other]);

            await user.selectOptions(screen.getByLabelText('Pilih Short URL:'), '2');

            expect(state.selectPreset).toHaveBeenCalledWith('2');
        });

        it('shows the log link only when an item is selected', () => {
            const { unmount } = renderPage();
            expect(screen.queryByRole('link', { name: /Log \/ Riwayat/ })).not.toBeInTheDocument();
            unmount();

            renderPage({ getSelectedItem: () => item });
            expect(screen.getByRole('link', { name: /Log \/ Riwayat/ })).toHaveAttribute('href', '/items/1/logs');
        });
    });

    describe('target banner', () => {
        it('is hidden without a selected item', () => {
            renderPage();

            expect(screen.queryByText(/akan mem-proxy ke/)).not.toBeInTheDocument();
        });

        it('is hidden when the selected item has no master url', () => {
            renderPage({
                getSelectedItem: () => ({ ...item, master_url: null }),
            });

            expect(screen.queryByText(/akan mem-proxy ke/)).not.toBeInTheDocument();
        });

        it('shows the gateway, master name and original url', () => {
            renderPage({ getSelectedItem: () => item });

            expect(screen.getByText(/akan mem-proxy ke/)).toBeInTheDocument();
            expect(screen.getByText('Backend A')).toBeInTheDocument();
            expect(screen.getByText('https://a.example.com/api')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: /Buka Log Lengkap/ })).toHaveAttribute('href', '/items/1/logs');
        });

        it('shows ALL when no methods are set and lists them otherwise', () => {
            const { unmount } = renderPage({ getSelectedItem: () => item });
            expect(screen.getByText('ALL')).toBeInTheDocument();
            unmount();

            renderPage({
                getSelectedItem: () => ({
                    ...item,
                    allow_method: ['GET', 'POST'],
                }),
            });
            expect(screen.getAllByText('GET').length).toBeGreaterThan(0);
            expect(screen.getAllByText('POST').length).toBeGreaterThan(0);
            expect(screen.queryByText('ALL')).not.toBeInTheDocument();
        });

        it('shows no status badge without an expiry', () => {
            renderPage({ getSelectedItem: () => item });

            expect(screen.queryByText(/Status:/)).not.toBeInTheDocument();
        });

        it('shows Status: Active for a future expiry', () => {
            renderPage({
                getSelectedItem: () => ({ ...item, expired_at: FUTURE }),
            });

            expect(screen.getByText('Status: Active')).toBeInTheDocument();
        });

        it('shows Status: Expired for a past expiry', () => {
            renderPage({
                getSelectedItem: () => ({ ...item, expired_at: PAST }),
            });

            expect(screen.getByText('Status: Expired')).toBeInTheDocument();
        });
    });

    describe('mode badge', () => {
        it('shows the real server mode by default', () => {
            renderPage();

            expect(screen.getByText('Mode: Real / Target Server')).toBeInTheDocument();
        });
    });

    describe('request bar', () => {
        it('shows the current short code and sub path', () => {
            renderPage({ shortCode: 'magang', subPath: 'users?page=1' });

            expect(screen.getByTitle('Short code')).toHaveValue('magang');
            expect(screen.getByTitle('Sub-path atau query opsional')).toHaveValue('users?page=1');
        });

        it('updates the store when the inputs change', () => {
            renderPage();

            fireEvent.change(screen.getByTitle('Short code'), {
                target: { value: 'rahasia' },
            });
            fireEvent.change(screen.getByTitle('Sub-path atau query opsional'), { target: { value: 'users' } });

            expect(state.setShortCode).toHaveBeenCalledWith('rahasia');
            expect(state.setSubPath).toHaveBeenCalledWith('users');
        });

        it('updates the method through the method select', async () => {
            const user = userEvent.setup();
            renderPage();

            await user.click(screen.getByRole('button', { name: 'pick-method-post' }));

            expect(state.setMethod).toHaveBeenCalledWith('POST');
        });
    });

    describe('endpoint select', () => {
        it('is hidden when there are no registered endpoints', () => {
            renderPage();

            expect(screen.queryByTestId('endpoint-select')).not.toBeInTheDocument();
        });

        it('shows the placeholder with the endpoint count and the current value', () => {
            renderPage({
                getAvailableEndpoints: () => endpoints,
                getSelectedEndpointValue: () => '1',
            });

            expect(screen.getByText('Pilih Endpoint (3)...')).toBeInTheDocument();
            expect(screen.getByTestId('endpoint-select')).toHaveAttribute('data-value', '1');
        });

        it('lists each endpoint with method, path and label', () => {
            renderPage({ getAvailableEndpoints: () => endpoints });

            expect(screen.getByText('/(root)')).toBeInTheDocument();
            expect(screen.getByText('/users')).toBeInTheDocument();
            expect(screen.getByText('/orders')).toBeInTheDocument();
            expect(screen.getAllByText('[GET]')).toHaveLength(2);
            expect(screen.getByText('[POST]')).toBeInTheDocument();
            expect(screen.getByText('— Users')).toBeInTheDocument();
        });

        it('selects the chosen endpoint and shows an info toast', async () => {
            const user = userEvent.setup();
            renderPage({ getAvailableEndpoints: () => endpoints });

            await user.click(screen.getByRole('button', { name: 'pick-endpoint-1' }));

            expect(state.selectEndpoint).toHaveBeenCalledWith('users', 'POST');
            expect(toastInfo).toHaveBeenCalledWith('Endpoint dipilih: POST /users');
        });

        it('labels the root endpoint as (root) in the toast', async () => {
            const user = userEvent.setup();
            renderPage({ getAvailableEndpoints: () => endpoints });

            await user.click(screen.getByRole('button', { name: 'pick-endpoint-0' }));

            expect(toastInfo).toHaveBeenCalledWith('Endpoint dipilih: GET /(root)');
        });

        it('ignores an empty selection', async () => {
            const user = userEvent.setup();
            renderPage({ getAvailableEndpoints: () => endpoints });

            await user.click(screen.getByRole('button', { name: 'pick-endpoint-empty' }));

            expect(state.selectEndpoint).not.toHaveBeenCalled();
            expect(toastInfo).not.toHaveBeenCalled();
        });
    });

    describe('send buttons', () => {
        it('shows a single Kirim button without cache', () => {
            renderPage();

            expect(screen.getByRole('button', { name: 'Kirim' })).toBeEnabled();
            expect(screen.queryByRole('button', { name: /No Cache/ })).not.toBeInTheDocument();
        });

        it('shows No Cache and Cache DB buttons when the endpoint is cached', () => {
            renderPage({
                getActiveEndpointSchema: () => ({ ...schema, is_cache: true }),
            });

            expect(screen.getByRole('button', { name: /Kirim \(No Cache\)/ })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Kirim \(Cache DB\)/ })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Kirim' })).not.toBeInTheDocument();
        });

        it('disables the button and shows Mengirim... while loading', () => {
            renderPage({ loading: true });

            expect(screen.getByRole('button', { name: /Mengirim/ })).toBeDisabled();
        });
    });

    describe('sending a request', () => {
        it('alerts and does not fetch when the short code is empty', async () => {
            const user = userEvent.setup();
            const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
            renderPage({ shortCode: '' });

            await user.click(screen.getByRole('button', { name: 'Kirim' }));

            expect(alertSpy).toHaveBeenCalledWith('Silakan tentukan short code URL terlebih dahulu.');
            expect(fetchMock).not.toHaveBeenCalled();
            expect(state.setLoading).not.toHaveBeenCalled();
        });

        it('sends a plain GET to the request url path', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{"ok":true}');
            renderPage({ getRequestUrlPath: () => '/magang/users?page=1' });

            await send(user);

            const { url, options } = lastRequest();
            expect(url).toBe('/magang/users?page=1');
            expect(options.method).toBe('GET');
            expect(options.headers).toEqual({ Accept: 'application/json' });
            expect(options.body).toBeUndefined();
            expect(state.setLoading).toHaveBeenNthCalledWith(1, true);
            expect(state.setSavedSchemaInfo).toHaveBeenCalledWith(null);
        });

        it('adds the bearer token when set', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{}');
            renderPage({ token: 'secret' });

            await send(user);

            expect(lastRequest().options.headers.Authorization).toBe('Bearer secret');
        });

        it.each(['POST', 'PUT', 'PATCH'])('sends the body and content type for %s', async (method) => {
            const user = userEvent.setup();
            mockFetch(200, '{}');
            renderPage({ method, requestBody: '{"a":1}' });

            await send(user);

            const { options } = lastRequest();
            expect(options.method).toBe(method);
            expect(options.headers['Content-Type']).toBe('application/json');
            expect(options.body).toBe('{"a":1}');
        });

        it('sends the content type but no body when the body is empty', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{}');
            renderPage({ method: 'POST', requestBody: '' });

            await send(user);

            const { options } = lastRequest();
            expect(options.headers['Content-Type']).toBe('application/json');
            expect(options.body).toBeUndefined();
        });

        it('sends no content type or body for DELETE', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{}');
            renderPage({ method: 'DELETE', requestBody: '{"a":1}' });

            await send(user);

            const { options } = lastRequest();
            expect(options.headers['Content-Type']).toBeUndefined();
            expect(options.body).toBeUndefined();
        });

        it('adds X-No-Cache only for the No Cache button', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{}');
            renderPage({
                getActiveEndpointSchema: () => ({ ...schema, is_cache: true }),
            });

            await send(user, /Kirim \(No Cache\)/);
            expect(lastRequest().options.headers['X-No-Cache']).toBe('true');

            await send(user, /Kirim \(Cache DB\)/);
            expect(lastRequest().options.headers['X-No-Cache']).toBeUndefined();
        });

        it('stores a formatted JSON response', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{"ok":true}', {
                statusText: 'OK',
                headers: { 'content-type': 'application/json' },
            });
            renderPage();

            await send(user);

            expect(state.setResponse).toHaveBeenCalledWith({
                status: 200,
                statusText: 'OK',
                timeMs: expect.any(Number),
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ ok: true }, null, 2),
                isJson: true,
            });
        });

        it('stores a non-JSON response as raw text', async () => {
            const user = userEvent.setup();
            mockFetch(200, '<html>hi</html>');
            renderPage();

            await send(user);

            expect(state.setResponse).toHaveBeenCalledWith(
                expect.objectContaining({
                    body: '<html>hi</html>',
                    isJson: false,
                }),
            );
        });

        it('falls back to OK / Error when statusText is empty', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{}');
            renderPage();
            await send(user);
            expect(state.setResponse).toHaveBeenLastCalledWith(expect.objectContaining({ statusText: 'OK' }));

            mockFetch(500, '{}');
            await send(user);
            expect(state.setResponse).toHaveBeenLastCalledWith(expect.objectContaining({ status: 500, statusText: 'Error' }));
        });

        it('stores a network error and stops loading', async () => {
            const user = userEvent.setup();
            fetchMock.mockRejectedValue(new Error('boom'));
            renderPage();

            await send(user);

            expect(state.setResponse).toHaveBeenCalledWith({
                status: 0,
                statusText: 'Network / Client Error',
                timeMs: expect.any(Number),
                headers: {},
                body: 'boom',
                isJson: false,
            });
        });

        it('uses a generic message for non-Error rejections', async () => {
            const user = userEvent.setup();
            fetchMock.mockRejectedValue('nope');
            renderPage();

            await send(user);

            expect(state.setResponse).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: 0,
                    body: 'Unknown connection error',
                }),
            );
        });
    });

    describe('auto-saving the response schema', () => {
        it('posts the inferred schema after a successful JSON response', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{"name":"Budi"}');
            renderPage({
                getSelectedItem: () => item,
                getCleanSubPath: () => 'users',
            });

            await send(user);

            expect(routerPost).toHaveBeenCalledTimes(1);
            const { url, data, options } = lastPost();
            expect(url).toBe('/schemas');
            expect(data).toEqual({
                item_short_id: 1,
                sub_path: 'users',
                http_method: 'GET',
                response_schema: { inferred: true, from: { name: 'Budi' } },
                is_validated: true,
                label: 'Endpoint /users',
            });
            expect(options.preserveScroll).toBe(true);
            expect(options.preserveState).toBe(true);
        });

        it('labels the root endpoint with the short code', async () => {
            const user = userEvent.setup();
            mockFetch(201, '{}');
            renderPage({
                getSelectedItem: () => item,
                getCleanSubPath: () => '',
            });

            await send(user);

            expect(lastPost().data.label).toBe('Endpoint Root /magang');
        });

        it('records the saved time and notifies on success', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{}');
            renderPage({
                getSelectedItem: () => item,
                getCleanSubPath: () => 'users',
            });

            await send(user);
            lastPost().options.onSuccess();

            expect(state.setSavedSchemaInfo).toHaveBeenLastCalledWith({
                savedAt: expect.any(Date),
            });
            expect(toastSuccess).toHaveBeenCalledWith('Response Schema otomatis tersimpan ke database!', {
                description: 'GET /users tersimpan di tabel schema_payloads',
            });
        });

        it('shows (root) in the success description for the root path', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{}');
            renderPage({
                getSelectedItem: () => item,
                getCleanSubPath: () => '',
            });

            await send(user);
            lastPost().options.onSuccess();

            expect(toastSuccess).toHaveBeenCalledWith(expect.any(String), {
                description: 'GET /(root) tersimpan di tabel schema_payloads',
            });
        });

        it('saves the endpoint without schema when auto-save is off and endpoint is not yet saved', async () => {
            const user = userEvent.setup();
            mockFetch(201, '{}');
            renderPage({
                getSelectedItem: () => item,
                getCleanSubPath: () => '/orders/?page=2',
                autoSaveSchema: false,
            });

            await send(user);

            expect(routerPost).toHaveBeenCalledTimes(1);
            expect(lastPost().data).toEqual({
                item_short_id: 1,
                sub_path: 'orders',
                http_method: 'GET',
                response_schema: null,
                is_validated: false,
                label: 'Endpoint /orders',
            });

            lastPost().options.onSuccess();
            expect(toastSuccess).toHaveBeenCalledWith('Endpoint tersimpan ke database!', {
                description: 'GET /orders ditambahkan ke Available Endpoints',
            });
        });

        it('does not post again when auto-save is off and endpoint is already in schema_payloads', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{}');
            renderPage({
                getSelectedItem: () => ({
                    ...item,
                    schema_payloads: [schema],
                }),
                getCleanSubPath: () => 'users',
                autoSaveSchema: false,
            });

            await send(user);

            expect(routerPost).not.toHaveBeenCalled();
        });

        it('does not post for a non-2xx response', async () => {
            const user = userEvent.setup();
            mockFetch(404, '{"message":"not found"}');
            renderPage({ getSelectedItem: () => item });

            await send(user);

            expect(routerPost).not.toHaveBeenCalled();
        });

        it('saves endpoint without schema for a non-JSON 2xx response when not yet saved', async () => {
            const user = userEvent.setup();
            mockFetch(201, 'Created');
            renderPage({
                getSelectedItem: () => item,
                getCleanSubPath: () => 'webhooks',
                method: 'POST',
            });

            await send(user);

            expect(routerPost).toHaveBeenCalledTimes(1);
            expect(lastPost().data).toEqual({
                item_short_id: 1,
                sub_path: 'webhooks',
                http_method: 'POST',
                response_schema: null,
                is_validated: false,
                label: 'Endpoint /webhooks',
            });
        });

        it('does not post without a selected item', async () => {
            const user = userEvent.setup();
            mockFetch(200, '{}');
            renderPage();

            await send(user);

            expect(routerPost).not.toHaveBeenCalled();
        });

        it('reflects the auto-save toggle and updates the store', async () => {
            const user = userEvent.setup();
            renderPage({ autoSaveSchema: true });

            const checkbox = screen.getByRole('checkbox', {
                name: /Otomatis simpan/,
            });
            expect(checkbox).toBeChecked();

            await user.click(checkbox);
            expect(state.setAutoSaveSchema).toHaveBeenCalledWith(false);
        });

        it('shows the saved indicator only when there is saved info', () => {
            const { unmount } = renderPage();
            expect(screen.queryByText(/Schema tersimpan/)).not.toBeInTheDocument();
            unmount();

            const savedAt = new Date('2024-01-01T10:00:00Z');
            renderPage({ savedSchemaInfo: { savedAt } });
            expect(screen.getByText(`Schema tersimpan (${savedAt.toLocaleTimeString('id-ID')})`)).toBeInTheDocument();
        });
    });

    describe('generate schema modal', () => {
        it('opens from the response inspector and closes again', async () => {
            const user = userEvent.setup();
            renderPage();

            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'open-generate' }));
            expect(screen.getByRole('dialog', { name: 'generate-modal' })).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'close-generate' }));
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
    });
});
