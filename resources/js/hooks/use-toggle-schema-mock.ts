import { useState } from 'react';
import { router } from '@inertiajs/react';
import { toast } from 'sonner';
import { toggleMock as toggleSchemaMock } from '@/actions/App/Http/Controllers/SchemaPayloadController';
import { generateFakeDataFromSchema } from '@/lib/json-schema';
import type { SchemaPayload } from '@/types';

export interface UseToggleSchemaMockHookOptions {
    variant?: 'schemas' | 'sandbox';
    onStart?: () => void;
    onFinish?: () => void;
}

export interface UseToggleSchemaMockOptions {
    onSuccess?: () => void;
    onError?: () => void;
}

export function useToggleSchemaMock(hookOptions?: UseToggleSchemaMockHookOptions) {
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const variant = hookOptions?.variant ?? 'schemas';

    const handleToggleMock = (
        schema: SchemaPayload,
        enableMock: boolean,
        options?: UseToggleSchemaMockOptions
    ) => {
        setTogglingId(schema.id);
        hookOptions?.onStart?.();

        const payload: Record<string, unknown> = {
            is_mock_enabled: enableMock,
        };

        if (variant === 'sandbox') {
            payload.use_faker = schema.use_faker ?? false;
            payload.is_cache = schema.is_cache ?? false;
        } else {
            // If activating mock for the first time without existing mock_response, generate initial mock data from schema
            if (enableMock && !schema.mock_response && schema.response_schema) {
                payload.mock_response = generateFakeDataFromSchema(schema.response_schema, undefined, 0, 3);
            }
        }

        router.patch(
            toggleSchemaMock(schema.id).url,
            payload as never,
            {
                preserveScroll: true,
                onSuccess: () => {
                    setTogglingId(null);
                    hookOptions?.onFinish?.();
                    if (variant === 'sandbox') {
                        toast.success(
                            enableMock
                                ? `Mock diaktifkan untuk [${schema.http_method}] /${schema.sub_path || '(root)'}`
                                : `Mock dinonaktifkan (Mode Real Server) untuk [${schema.http_method}] /${schema.sub_path || '(root)'}`
                        );
                    } else {
                        toast.success(
                            enableMock
                                ? `Endpoint /${schema.sub_path || '(root)'} dialihkan ke data Fake / Mock.`
                                : `Endpoint /${schema.sub_path || '(root)'} dialihkan ke sumber Real / Asli.`
                        );
                    }
                    options?.onSuccess?.();
                },
                onError: () => {
                    setTogglingId(null);
                    hookOptions?.onFinish?.();
                    if (variant === 'sandbox') {
                        toast.error('Gagal memperbarui status mock.');
                    } else {
                        toast.error('Gagal mengubah mode mock gateway.');
                    }
                    options?.onError?.();
                },
            }
        );
    };

    const handleToggleFaker = (
        schema: SchemaPayload,
        useFaker: boolean,
        options?: UseToggleSchemaMockOptions
    ) => {
        const hasFakerDef = Boolean(
            schema.faker_definition_id ??
            (schema as any).faker_definition?.id ??
            (schema as any).fakerDefinition?.id
        );

        if (variant === 'sandbox' && useFaker && !hasFakerDef) {
            toast.error('Faker Definition belum ditemukan untuk endpoint ini.', {
                description: 'Buka tab "Faker Form" di dialog Schema dan klik "Simpan ke Faker Definitions" terlebih dahulu.',
                duration: 6000,
            });
            return;
        }

        setTogglingId(schema.id);
        hookOptions?.onStart?.();

        const payload: Record<string, unknown> = {
            is_mock_enabled: schema.is_mock_enabled,
            use_faker: useFaker,
        };
        if (variant === 'sandbox') {
            payload.is_cache = schema.is_cache ?? false;
        } else if (schema.is_cache !== undefined) {
            payload.is_cache = schema.is_cache;
        }

        router.patch(
            toggleSchemaMock(schema.id).url,
            payload as never,
            {
                preserveScroll: true,
                onSuccess: () => {
                    setTogglingId(null);
                    hookOptions?.onFinish?.();
                    if (variant === 'sandbox') {
                        toast.success(
                            useFaker
                                ? `Mode Faker Mock Generator aktif untuk [${schema.http_method}] /${schema.sub_path || '(root)'}`
                                : `Mode Static Mock Response aktif untuk [${schema.http_method}] /${schema.sub_path || '(root)'}`
                        );
                    } else {
                        toast.success(
                            useFaker
                                ? `Endpoint /${schema.sub_path || '(root)'} diatur ke mode Faker Mock Generator.`
                                : `Endpoint /${schema.sub_path || '(root)'} diatur ke mode Static Mock Response.`
                        );
                    }
                    options?.onSuccess?.();
                },
                onError: () => {
                    setTogglingId(null);
                    hookOptions?.onFinish?.();
                    toast.error('Gagal memperbarui mode Faker generator.');
                    options?.onError?.();
                },
            }
        );
    };

    const handleToggleCache = (
        schema: SchemaPayload,
        isCache: boolean,
        options?: UseToggleSchemaMockOptions
    ) => {
        setTogglingId(schema.id);
        hookOptions?.onStart?.();

        const payload: Record<string, unknown> = {
            is_mock_enabled: schema.is_mock_enabled,
            use_faker: schema.use_faker ?? false,
            is_cache: isCache,
        };

        router.patch(
            toggleSchemaMock(schema.id).url,
            payload as never,
            {
                preserveScroll: true,
                onSuccess: () => {
                    setTogglingId(null);
                    hookOptions?.onFinish?.();
                    if (variant === 'sandbox') {
                        toast.success(
                            isCache
                                ? `Caching diaktifkan untuk [${schema.http_method}] /${schema.sub_path || '(root)'}`
                                : `Caching dinonaktifkan untuk [${schema.http_method}] /${schema.sub_path || '(root)'}`
                        );
                    } else {
                        toast.success(
                            isCache
                                ? `Caching diaktifkan untuk Endpoint /${schema.sub_path || '(root)'}.`
                                : `Caching dinonaktifkan untuk Endpoint /${schema.sub_path || '(root)'}.`
                        );
                    }
                    options?.onSuccess?.();
                },
                onError: () => {
                    setTogglingId(null);
                    hookOptions?.onFinish?.();
                    if (variant === 'sandbox') {
                        toast.error('Gagal memperbarui status cache.');
                    } else {
                        toast.error('Gagal mengubah pengaturan caching.');
                    }
                    options?.onError?.();
                },
            }
        );
    };

    const handleUpdateRowCount = (
        schema: SchemaPayload,
        count: number,
        options?: UseToggleSchemaMockOptions
    ) => {
        setTogglingId(schema.id);
        hookOptions?.onStart?.();
        const newMockData = generateFakeDataFromSchema(schema.response_schema, undefined, 0, count);
        router.patch(
            toggleSchemaMock(schema.id).url,
            {
                is_mock_enabled: true,
                mock_response: newMockData,
            } as never,
            {
                preserveScroll: true,
                onSuccess: () => {
                    setTogglingId(null);
                    hookOptions?.onFinish?.();
                    toast.success(`Data Fake disimpan ke database dengan ${count} baris data.`);
                    options?.onSuccess?.();
                },
                onError: () => {
                    setTogglingId(null);
                    hookOptions?.onFinish?.();
                    toast.error('Gagal memperbarui data fake ke database.');
                    options?.onError?.();
                },
            }
        );
    };

    return {
        togglingId,
        handleToggleMock,
        handleToggleFaker,
        handleToggleCache,
        handleUpdateRowCount,
        detectMockRowCount,
    };
}

/**
 * Detect the number of rows / array items present in a mock response.
 */
export function detectMockRowCount(mockResponse: unknown): number {
    if (!mockResponse) {
        return 0;
    }
    if (Array.isArray(mockResponse)) {
        return mockResponse.length;
    }
    if (typeof mockResponse === 'object' && mockResponse !== null) {
        const obj = mockResponse as Record<string, unknown>;
        for (const key of ['data', 'items', 'results', 'records', 'list', 'rows', 'payload']) {
            if (Array.isArray(obj[key])) {
                return obj[key].length;
            }
        }
        for (const val of Object.values(obj)) {
            if (Array.isArray(val)) {
                return val.length;
            }
        }
        return 1;
    }
    return 1;
}
