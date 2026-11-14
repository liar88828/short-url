import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { SchemaPayloadModal } from '@/pages/schemas/schema-payload-modal';
import type { ItemShort, SchemaPayload } from '@/types';

const routerPost = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();

vi.mock('@inertiajs/react', () => ({
    router: { post: (...args: unknown[]) => routerPost(...args) },
}));

vi.mock('@/actions/App/Http/Controllers/SchemaPayloadController', () => ({
    store: () => ({ url: '/schemas' }),
}));

vi.mock('sonner', () => ({
    toast: {
        success: (...args: unknown[]) => toastSuccess(...args),
        error: (...args: unknown[]) => toastError(...args),
    },
}));

vi.mock('@/components/copy-button', () => ({
    CopyButton: ({ label }: { label: string }) => <button type="button">{label}</button>,
}));

type PostOptions = {
    preserveScroll?: boolean;
    onSuccess?: () => void;
    onError?: (errors: Record<string, string>) => void;
};

function lastPost(): {
    url: string;
    data: Record<string, unknown>;
    options: PostOptions;
} {
    const [url, data, options] = routerPost.mock.calls[routerPost.mock.calls.length - 1];

    return { url, data, options };
}

const itemShort: ItemShort = {
    id: 42,
    master_url_id: 1,
    short_name: 'Sistem Magang',
    short_url: 'magang',
    short_token: 'token',
    allow_method: null,
    allow_endpoints: null,
    expired_at: null,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
};

const editingSchema: SchemaPayload = {
    id: 9,
    item_short_id: 42,
    sub_path: 'users',
    http_method: 'POST',
    response_schema: {
        type: 'object',
        properties: { name: { type: 'string' } },
    },
    validated_at: '2024-02-02T00:00:00Z',
    label: 'Users Endpoint',
    notes: 'Catatan user',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
};

type RenderOptions = {
    open?: boolean;
    editing?: SchemaPayload | null;
};

function renderModal({ open = true, editing = null }: RenderOptions = {}) {
    const onOpenChange = vi.fn();
    const onClose = vi.fn();
    const onSuccess = vi.fn();

    render(<SchemaPayloadModal open={open} onOpenChange={onOpenChange} onClose={onClose} onSuccess={onSuccess} itemShort={itemShort} editingSchema={editing} />);

    return { onOpenChange, onClose, onSuccess };
}

function schemaTextarea(): HTMLTextAreaElement {
    return screen.getByLabelText(/Format JSON Schema/) as HTMLTextAreaElement;
}

async function openTab(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
    await user.click(screen.getByRole('button', { name }));
}

describe('SchemaPayloadModal', () => {
    beforeEach(() => {
        routerPost.mockReset();
        toastSuccess.mockReset();
        toastError.mockReset();
    });

    describe('rendering', () => {
        it('renders nothing when closed', () => {
            renderModal({ open: false });

            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });

        it('shows the create title and defaults when there is no editing schema', async () => {
            const user = userEvent.setup();
            renderModal();

            expect(screen.getByRole('dialog')).toBeInTheDocument();
            expect(screen.getByText('Buat Schema Payload')).toBeInTheDocument();
            expect(screen.getByLabelText('HTTP Method')).toHaveValue('GET');
            expect(screen.getByLabelText(/Sub Path Endpoint/)).toHaveValue('');
            expect(screen.getByText('/magang/')).toBeInTheDocument();

            const inferred = JSON.parse(schemaTextarea().value);
            expect(inferred).toBeTypeOf('object');

            await openTab(user, /Validasi & Pengaturan/);
            expect(screen.getByRole('checkbox', { name: /Validasi & Setujui/ })).toBeChecked();
        });

        it('populates every field from the editing schema', async () => {
            const user = userEvent.setup();
            renderModal({ editing: editingSchema });

            expect(screen.getByText('Edit Schema Payload')).toBeInTheDocument();
            expect(screen.getByLabelText('HTTP Method')).toHaveValue('POST');
            expect(screen.getByLabelText(/Sub Path Endpoint/)).toHaveValue('users');
            expect(JSON.parse(schemaTextarea().value)).toEqual(editingSchema.response_schema);

            await openTab(user, /Validasi & Pengaturan/);
            expect(screen.getByLabelText(/Label \/ Nama Endpoint/)).toHaveValue('Users Endpoint');
            expect(screen.getByLabelText(/Catatan \/ Dokumentasi/)).toHaveValue('Catatan user');
            expect(screen.getByRole('checkbox', { name: /Validasi & Setujui/ })).toBeChecked();
        });

        it('falls back to default JSON when the editing schema has none', async () => {
            const user = userEvent.setup();
            renderModal({
                editing: {
                    ...editingSchema,
                    response_schema: null,
                    validated_at: null,
                },
            });

            expect(JSON.parse(schemaTextarea().value)).toEqual({
                type: 'object',
            });

            await openTab(user, /Validasi & Pengaturan/);
            expect(screen.getByRole('checkbox', { name: /Validasi & Setujui/ })).not.toBeChecked();
        });

        it('switches between the two tabs', async () => {
            const user = userEvent.setup();
            renderModal();

            expect(screen.getByLabelText(/Format JSON Schema/)).toBeInTheDocument();

            await openTab(user, /Validasi & Pengaturan/);
            expect(screen.getByLabelText(/Label \/ Nama Endpoint/)).toBeInTheDocument();
            expect(screen.queryByLabelText(/Format JSON Schema/)).not.toBeInTheDocument();

            await openTab(user, /Inferred JSON Schema/);
            expect(screen.getByLabelText(/Format JSON Schema/)).toBeInTheDocument();
        });

        it('shows the sub path input in the header', () => {
            renderModal();

            fireEvent.change(screen.getByLabelText(/Sub Path Endpoint/), {
                target: { value: '/master-prodi' },
            });

            expect(screen.getByLabelText(/Sub Path Endpoint/)).toHaveValue('/master-prodi');
        });
    });

    describe('closing', () => {
        it('calls onOpenChange(false) and onClose when Batal is clicked', async () => {
            const user = userEvent.setup();
            const { onOpenChange, onClose } = renderModal();

            await user.click(screen.getByRole('button', { name: 'Batal' }));

            expect(onOpenChange).toHaveBeenCalledWith(false);
            expect(onClose).toHaveBeenCalledTimes(1);
        });
    });

    describe('JSON helpers', () => {
        it('formats the schema JSON', async () => {
            const user = userEvent.setup();
            renderModal();

            fireEvent.change(schemaTextarea(), {
                target: { value: '{"type":"object"}' },
            });
            await user.click(screen.getByRole('button', { name: 'Format JSON' }));

            expect(schemaTextarea()).toHaveValue('{\n  "type": "object"\n}');
            expect(toastError).not.toHaveBeenCalled();
        });

        it('reports an error when formatting an invalid schema', async () => {
            const user = userEvent.setup();
            renderModal();

            fireEvent.change(schemaTextarea(), {
                target: { value: '{bad json' },
            });
            await user.click(screen.getByRole('button', { name: 'Format JSON' }));

            expect(toastError).toHaveBeenCalledWith('JSON Schema tidak valid');
            expect(schemaTextarea()).toHaveValue('{bad json');
        });
    });

    describe('saving', () => {
        it('posts the form data for a new schema', async () => {
            const user = userEvent.setup();
            renderModal();

            await user.selectOptions(screen.getByLabelText('HTTP Method'), 'PUT');
            fireEvent.change(screen.getByLabelText(/Sub Path Endpoint/), {
                target: { value: '  /users/list  ' },
            });
            fireEvent.change(schemaTextarea(), {
                target: { value: '{"type":"array"}' },
            });

            await openTab(user, /Validasi & Pengaturan/);
            fireEvent.change(screen.getByLabelText(/Label \/ Nama Endpoint/), {
                target: { value: 'List Users' },
            });
            fireEvent.change(screen.getByLabelText(/Catatan \/ Dokumentasi/), {
                target: { value: 'Catatan baru' },
            });
            await user.click(screen.getByRole('checkbox', { name: /Validasi & Setujui/ }));

            await user.click(screen.getByRole('button', { name: /Simpan Schema Payload/ }));

            expect(routerPost).toHaveBeenCalledTimes(1);
            const { url, data, options } = lastPost();
            expect(url).toBe('/schemas');
            expect(data).toEqual({
                id: undefined,
                item_short_id: 42,
                sub_path: 'users/list',
                http_method: 'PUT',
                response_schema: { type: 'array' },
                is_validated: false,
                label: 'List Users',
                notes: 'Catatan baru',
            });
            expect(options.preserveScroll).toBe(true);
        });

        it('includes the schema id when editing', async () => {
            const user = userEvent.setup();
            renderModal({ editing: editingSchema });

            await user.click(screen.getByRole('button', { name: /Simpan Schema Payload/ }));

            const { data } = lastPost();
            expect(data.id).toBe(9);
            expect(data.sub_path).toBe('users');
            expect(data.http_method).toBe('POST');
            expect(data.is_validated).toBe(true);
        });

        it('does not post and shows an error when the schema JSON is invalid', async () => {
            const user = userEvent.setup();
            renderModal();

            fireEvent.change(schemaTextarea(), { target: { value: '{oops' } });
            await user.click(screen.getByRole('button', { name: /Simpan Schema Payload/ }));

            expect(routerPost).not.toHaveBeenCalled();
            expect(toastError).toHaveBeenCalledWith('Format JSON Schema tidak valid. Mohon periksa kembali.');
        });

        it('shows the saving state and disables the buttons while the request runs', async () => {
            const user = userEvent.setup();
            renderModal();

            await user.click(screen.getByRole('button', { name: /Simpan Schema Payload/ }));

            expect(screen.getByRole('button', { name: /Menyimpan/ })).toBeDisabled();
            expect(screen.getByRole('button', { name: 'Batal' })).toBeDisabled();
        });

        it('closes, notifies and calls onSuccess when the request succeeds', async () => {
            const user = userEvent.setup();
            const { onOpenChange, onClose, onSuccess } = renderModal();

            await user.click(screen.getByRole('button', { name: /Simpan Schema Payload/ }));
            act(() => lastPost().options.onSuccess?.());

            expect(onOpenChange).toHaveBeenCalledWith(false);
            expect(onClose).toHaveBeenCalledTimes(1);
            expect(onSuccess).toHaveBeenCalledTimes(1);
            expect(toastSuccess).toHaveBeenCalledWith('Schema Payload berhasil disimpan!');
        });

        it('shows the validation errors and re-enables saving when the request fails', async () => {
            const user = userEvent.setup();
            const { onSuccess } = renderModal();

            await user.click(screen.getByRole('button', { name: /Simpan Schema Payload/ }));
            act(() =>
                lastPost().options.onError?.({
                    sub_path: 'Sub path wajib',
                    http_method: 'Method salah',
                }),
            );

            expect(toastError).toHaveBeenCalledWith('Gagal menyimpan schema', {
                description: 'Sub path wajib, Method salah',
            });
            expect(onSuccess).not.toHaveBeenCalled();
            expect(
                await screen.findByRole('button', {
                    name: /Simpan Schema Payload/,
                }),
            ).toBeEnabled();
        });
    });
});
