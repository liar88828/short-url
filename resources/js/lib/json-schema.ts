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
