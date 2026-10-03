/**
 * Utility to recursively infer a JSON Schema (draft-07 compatible) from any parsed JSON data.
 */
export function inferJsonSchema(value: unknown): Record<string, unknown> {
    if (value === null) {
        return { type: 'null' };
    }

    if (Array.isArray(value)) {
        if (value.length === 0) {
            return {
                type: 'array',
                items: { type: 'string' },
            };
        }

        // Merge property types across array elements for robust schema inference
        const itemSchema = inferJsonSchema(value[0]);
        return {
            type: 'array',
            items: itemSchema,
            description: `Array of ${value.length} items`,
        };
    }

    if (typeof value === 'object') {
        const properties: Record<string, unknown> = {};
        const required: string[] = [];

        for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
            properties[k] = inferJsonSchema(v);
            required.push(k);
        }

        return {
            type: 'object',
            properties,
            required,
        };
    }

    if (typeof value === 'number') {
        return Number.isInteger(value) ? { type: 'integer' } : { type: 'number' };
    }

    if (typeof value === 'boolean') {
        return { type: 'boolean' };
    }

    if (typeof value === 'string') {
        // Date / ISO string detection
        if (/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?/.test(value)) {
            return { type: 'string', format: 'date-time' };
        }
        // UUID detection
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
            return { type: 'string', format: 'uuid' };
        }
        // URL detection
        if (/^https?:\/\//.test(value)) {
            return { type: 'string', format: 'uri' };
        }
        return { type: 'string' };
    }

    return { type: typeof value };
}

/**
 * Generate a random UUID string.
 */
function randomUUID(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

/**
 * Generate synthetic / fake mock data conforming to a JSON Schema draft-07.
 */
export function generateFakeDataFromSchema(
    schema: Record<string, unknown> | null | undefined,
    fieldName = '',
    itemIndex = 0,
    arrayCount = 3
): unknown {
    if (!schema || typeof schema !== 'object') {
        return 'Fake Sample Data';
    }

    const type = schema.type as string | undefined;

    // Handle Array schema
    if (type === 'array') {
        const itemSchema = (schema.items as Record<string, unknown>) ?? { type: 'string' };
        const results: unknown[] = [];
        const count = Math.max(1, Math.min(arrayCount, 100));

        for (let i = 0; i < count; i++) {
            results.push(generateFakeDataFromSchema(itemSchema, fieldName, i, count));
        }
        return results;
    }

    // Handle Object schema
    if (type === 'object') {
        const properties = (schema.properties as Record<string, Record<string, unknown>>) ?? {};
        const result: Record<string, unknown> = {};

        for (const [key, propSchema] of Object.entries(properties)) {
            result[key] = generateFakeDataFromSchema(propSchema, key, itemIndex, arrayCount);
        }
        return result;
    }

    // Handle String schema with context-aware semantic faker values
    if (type === 'string') {
        const format = schema.format as string | undefined;
        const lowerKey = fieldName.toLowerCase();

        if (format === 'uuid' || lowerKey === 'id' || lowerKey.endsWith('_id') || lowerKey === 'uuid') {
            return randomUUID();
        }

        if (format === 'date-time' || lowerKey.includes('created_at') || lowerKey.includes('updated_at') || lowerKey.includes('accessed_at')) {
            const date = new Date(Date.now() - (itemIndex * 3600 * 1000 + Math.floor(Math.random() * 3600000)));
            return date.toISOString();
        }

        if (format === 'date' || lowerKey.includes('date') || lowerKey.includes('tanggal')) {
            return new Date().toISOString().split('T')[0];
        }

        if (format === 'uri' || lowerKey.includes('url') || lowerKey.includes('link')) {
            return `https://api.example.com/data/${itemIndex + 1}`;
        }

        if (format === 'email' || lowerKey.includes('email')) {
            const names = ['budi', 'siti', 'agus', 'dewi', 'ahmad', 'fitri'];
            return `${names[itemIndex % names.length] || 'user'}${itemIndex + 1}@example.com`;
        }

        if (lowerKey.includes('program_studi') || lowerKey.includes('prodi') || lowerKey.includes('jurusan')) {
            const prodis = [
                'Teknik Informatika',
                'Sistem Informasi',
                'Pendidikan Agama Islam',
                'Ilmu Hukum',
                'Manajemen',
                'Farmasi',
                'Agribisnis',
                'Kedokteran',
                'Teknik Mesin',
                'Teknik Kimia',
            ];
            return prodis[itemIndex % prodis.length];
        }

        if (lowerKey.includes('fakultas')) {
            const fakultas = ['TEKNIK', 'EKONOMI DAN BISNIS', 'AGAMA ISLAM', 'HUKUM', 'FARMASI', 'KEDOKTERAN'];
            return fakultas[itemIndex % fakultas.length];
        }

        if (lowerKey.includes('jenjang')) {
            const jenjang = ['S1', 'S2', 'S3', 'Profesi', 'D3'];
            return jenjang[itemIndex % jenjang.length];
        }

        if (lowerKey.includes('status') || lowerKey.includes('akreditasi')) {
            return 'TERAKREDITASI UNGGUL';
        }

        if (lowerKey.includes('kode') || lowerKey.includes('code')) {
            return `KD-${55201 + itemIndex}`;
        }

        if (lowerKey.includes('token')) {
            return `fake_token_${randomUUID().replace(/-/g, '').slice(0, 24)}`;
        }

        if (lowerKey.includes('nama') || lowerKey.includes('name')) {
            const names = ['Ahmad Dahlan', 'Siti Rahma', 'Budi Santoso', 'Dewi Lestari', 'Eko Prasetyo', 'Fauzan Hakim'];
            return names[itemIndex % names.length];
        }

        if (lowerKey.includes('phone') || lowerKey.includes('telepon') || lowerKey.includes('hp')) {
            return `0812345678${(itemIndex + 10).toString().slice(-2)}`;
        }

        if (lowerKey.includes('ip') || lowerKey.includes('ip_address')) {
            return `192.168.1.${itemIndex + 10}`;
        }

        return `Sample ${fieldName || 'Text'} ${itemIndex + 1}`;
    }

    // Handle Number & Integer schema
    if (type === 'integer' || type === 'number') {
        const lowerKey = fieldName.toLowerCase();
        if (lowerKey === 'id' || lowerKey.endsWith('_id')) {
            return itemIndex + 1;
        }
        if (lowerKey.includes('status_code') || lowerKey.includes('status')) {
            return 200;
        }
        if (lowerKey.includes('is_active') || lowerKey.includes('active')) {
            return 1;
        }
        if (lowerKey.includes('duration') || lowerKey.includes('time') || lowerKey.includes('ms')) {
            return Math.floor(Math.random() * 80) + 15;
        }
        if (lowerKey.includes('count') || lowerKey.includes('total')) {
            return (itemIndex + 1) * 10;
        }
        return type === 'integer' ? (itemIndex + 1) * 100 : parseFloat(((itemIndex + 1) * 10.5).toFixed(2));
    }

    // Handle Boolean schema
    if (type === 'boolean') {
        return true;
    }

    if (type === 'null') {
        return null;
    }

    return `Fake Value ${itemIndex + 1}`;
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

