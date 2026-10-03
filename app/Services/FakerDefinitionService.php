<?php

namespace App\Services;

use App\Data\FakerDefinitionData;
use App\Models\FakerDefinition;
use App\Models\SchemaPayload;
use Illuminate\Database\Eloquent\Collection;

class FakerDefinitionService
{
    /**
     * Get all faker definitions for a specific item short.
     */
    public function getByItemShort(int $itemShortId): Collection
    {
        return FakerDefinition::query()
            ->where('item_short_id', $itemShortId)
            ->with('schemaPayload:id,label,http_method,sub_path')
            ->orderByDesc('updated_at')
            ->get();
    }

    /**
     * Store or update a faker definition.
     *
     * @param  FakerDefinitionData|array{
     *     id?: ?int,
     *     item_short_id: int|string,
     *     schema_payload_id?: ?int,
     *     label?: ?string,
     *     sub_path?: ?string,
     *     http_method: string,
     *     faker_fields: array<int, array{key: string, fakerMethod?: ?string, faker_method?: ?string}>,
     *     php_code?: ?string,
     *     sample_output?: mixed,
     *     item_count?: ?int,
     *     is_array?: ?bool
     * }  $data
     */
    public function storeOrUpdate(FakerDefinitionData|array $data): FakerDefinition
    {
        if (is_array($data)) {
            $data = FakerDefinitionData::from($data);
        }

        $subPath = ltrim((string) ($data->sub_path ?? ''), '/');
        $httpMethod = strtoupper($data->http_method);
        $itemShortId = (int) $data->item_short_id;

        $sampleOutput = $data->sample_output;
        if (is_string($sampleOutput)) {
            $decoded = json_decode($sampleOutput, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $sampleOutput = $decoded;
            }
        }

        // Normalize faker_fields keys
        $normalizedFields = array_map(function ($field) {
            return [
                'key' => (string) ($field['key'] ?? ''),
                'faker_method' => (string) ($field['faker_method'] ?? $field['fakerMethod'] ?? 'fake()->word()'),
            ];
        }, $data->faker_fields);

        $phpCode = $data->php_code ?? $this->generatePhpArrayCode($normalizedFields);

        $attributes = [
            'item_short_id' => $itemShortId,
            'schema_payload_id' => $data->schema_payload_id,
            'label' => $data->label,
            'sub_path' => $subPath,
            'http_method' => $httpMethod,
            'faker_fields' => $normalizedFields,
            'php_code' => $phpCode,
            'sample_output' => $sampleOutput,
            'item_count' => (int) ($data->item_count ?? 3),
            'is_array' => (bool) ($data->is_array ?? true),
        ];

        if (! empty($data->id)) {
            $fakerDef = FakerDefinition::findOrFail($data->id);
            $fakerDef->update($attributes);
        } else {
            $fakerDef = FakerDefinition::create($attributes);
        }

        return $fakerDef;
    }

    /**
     * Generate PHP array code from normalized faker fields.
     *
     * @param  array<int, array{key: string, faker_method: string}>  $fields
     */
    public function generatePhpArrayCode(array $fields): string
    {
        $lines = array_map(function ($field) {
            return "    '{$field['key']}' => {$field['faker_method']},";
        }, $fields);

        return "[\n".implode("\n", $lines)."\n]";
    }

    /**
     * Automatically sync or create a FakerDefinition record from a SchemaPayload.
     */
    public function syncFromSchemaPayload(SchemaPayload $schemaPayload): ?FakerDefinition
    {
        $fields = [];
        $isArray = true;
        $itemCount = 3;

        // 1. Check if mock_faker is present
        if (! empty($schemaPayload->mock_faker) && is_array($schemaPayload->mock_faker)) {
            $rawFields = $schemaPayload->mock_faker['faker_fields'] ?? $schemaPayload->mock_faker;
            if (is_array($rawFields) && isset($rawFields[0]['key'])) {
                foreach ($rawFields as $rf) {
                    $fields[] = [
                        'key' => (string) ($rf['key'] ?? ''),
                        'faker_method' => (string) ($rf['faker_method'] ?? $rf['fakerMethod'] ?? 'fake()->word()'),
                    ];
                }
                $isArray = (bool) ($schemaPayload->mock_faker['is_array'] ?? true);
                $itemCount = (int) ($schemaPayload->mock_faker['item_count'] ?? 3);
            }
        }

        // 2. If no fields, infer from response_schema
        if (empty($fields) && ! empty($schemaPayload->response_schema) && is_array($schemaPayload->response_schema)) {
            $schema = $schemaPayload->response_schema;
            $type = $schema['type'] ?? 'object';
            $properties = [];

            if ($type === 'array' && isset($schema['items']) && is_array($schema['items'])) {
                $isArray = true;
                $properties = $schema['items']['properties'] ?? [];
            } elseif ($type === 'object') {
                $properties = $schema['properties'] ?? [];
                $isArray = false;
            }

            foreach ($properties as $propKey => $propSchema) {
                $propType = is_array($propSchema) ? ($propSchema['type'] ?? 'string') : 'string';
                $fields[] = [
                    'key' => (string) $propKey,
                    'faker_method' => $this->inferFakerMethod((string) $propKey, $propType),
                ];
            }
        }

        // 3. If still no fields, infer from mock_response template
        if (empty($fields) && ! empty($schemaPayload->mock_response)) {
            $sample = $schemaPayload->mock_response;
            if (is_array($sample)) {
                if (array_is_list($sample) && ! empty($sample) && is_array($sample[0])) {
                    $isArray = true;
                    $first = $sample[0];
                    foreach ($first as $k => $v) {
                        $fields[] = [
                            'key' => (string) $k,
                            'faker_method' => $this->inferFakerMethod((string) $k, gettype($v), $v),
                        ];
                    }
                } else {
                    $isArray = false;
                    foreach ($sample as $k => $v) {
                        if (! is_array($v)) {
                            $fields[] = [
                                'key' => (string) $k,
                                'faker_method' => $this->inferFakerMethod((string) $k, gettype($v), $v),
                            ];
                        }
                    }
                }
            }
        }

        if (empty($fields)) {
            return null;
        }

        $phpCode = $this->generatePhpArrayCode($fields);

        // Find existing FakerDefinition linked to this schema or matching endpoint
        $fakerDef = null;
        if ($schemaPayload->faker_definition_id) {
            $fakerDef = FakerDefinition::find($schemaPayload->faker_definition_id);
        }

        if (! $fakerDef) {
            $fakerDef = FakerDefinition::where('schema_payload_id', $schemaPayload->id)->first();
        }

        if (! $fakerDef) {
            $fakerDef = FakerDefinition::where('item_short_id', $schemaPayload->item_short_id)
                ->where('sub_path', $schemaPayload->sub_path)
                ->where('http_method', $schemaPayload->http_method)
                ->first();
        }

        $attributes = [
            'item_short_id' => $schemaPayload->item_short_id,
            'schema_payload_id' => $schemaPayload->id,
            'label' => $schemaPayload->label ?? "Faker Definition for /{$schemaPayload->sub_path}",
            'sub_path' => $schemaPayload->sub_path,
            'http_method' => $schemaPayload->http_method,
            'faker_fields' => $fields,
            'php_code' => $phpCode,
            'sample_output' => $schemaPayload->mock_response,
            'item_count' => $itemCount,
            'is_array' => $isArray,
        ];

        if ($fakerDef) {
            $fakerDef->update($attributes);
        } else {
            $fakerDef = FakerDefinition::create($attributes);
        }

        if ($schemaPayload->faker_definition_id !== $fakerDef->id) {
            $schemaPayload->updateQuietly([
                'faker_definition_id' => $fakerDef->id,
            ]);
        }

        return $fakerDef;
    }

    /**
     * Infer appropriate Faker method expression based on key name and type.
     */
    public function inferFakerMethod(string $key, mixed $type = 'string', mixed $sampleVal = null): string
    {
        $k = strtolower(trim($key));

        if ($k === 'id') {
            return 'fake()->numberBetween(1, 10000)';
        }
        if (str_contains($k, 'uuid') || $k === 'guid') {
            return 'fake()->uuid()';
        }
        if (str_contains($k, 'email')) {
            return 'fake()->safeEmail()';
        }
        if (str_contains($k, 'first_name') || str_contains($k, 'firstname')) {
            return 'fake()->firstName()';
        }
        if (str_contains($k, 'last_name') || str_contains($k, 'lastname')) {
            return 'fake()->lastName()';
        }
        if (str_contains($k, 'name') || str_contains($k, 'author') || str_contains($k, 'user')) {
            return 'fake()->name()';
        }
        if (str_contains($k, 'username') || str_contains($k, 'login')) {
            return 'fake()->userName()';
        }
        if (str_contains($k, 'phone') || str_contains($k, 'tel') || str_contains($k, 'mobile')) {
            return 'fake()->phoneNumber()';
        }
        if (str_contains($k, 'address') || str_contains($k, 'street')) {
            return 'fake()->streetAddress()';
        }
        if (str_contains($k, 'city')) {
            return 'fake()->city()';
        }
        if (str_contains($k, 'country')) {
            return 'fake()->country()';
        }
        if (str_contains($k, 'postcode') || str_contains($k, 'zip')) {
            return 'fake()->postcode()';
        }
        if (str_contains($k, 'created_at') || str_contains($k, 'updated_at') || str_contains($k, 'timestamp')) {
            return 'now()->toIso8601String()';
        }
        if (str_contains($k, 'date')) {
            return 'fake()->date()';
        }
        if (str_contains($k, 'time')) {
            return 'fake()->time()';
        }
        if (str_contains($k, 'title')) {
            return 'fake()->sentence(3)';
        }
        if (str_contains($k, 'desc') || str_contains($k, 'note') || str_contains($k, 'bio')) {
            return 'fake()->paragraph(2)';
        }
        if (str_contains($k, 'avatar') || str_contains($k, 'image') || str_contains($k, 'photo')) {
            return 'fake()->imageUrl(400, 400)';
        }
        if (str_contains($k, 'url') || str_contains($k, 'link') || str_contains($k, 'website')) {
            return 'fake()->url()';
        }
        if (str_contains($k, 'status')) {
            return "fake()->randomElement(['active', 'pending', 'inactive'])";
        }
        if (str_contains($k, 'role')) {
            return "fake()->randomElement(['admin', 'user', 'manager'])";
        }
        if (str_contains($k, 'price') || str_contains($k, 'amount') || str_contains($k, 'cost')) {
            return 'round(fake()->randomFloat(2, 10, 1000), 2)';
        }

        if ($type === 'integer' || is_int($sampleVal)) {
            return 'fake()->numberBetween(1, 1000)';
        }
        if ($type === 'number' || is_float($sampleVal)) {
            return 'round(fake()->randomFloat(2, 5, 500), 2)';
        }
        if ($type === 'boolean' || is_bool($sampleVal)) {
            return 'fake()->boolean()';
        }

        return 'fake()->word()';
    }

    /**
     * Delete the specified faker definition.
     */
    public function delete(FakerDefinition $fakerDefinition): bool
    {
        return (bool) $fakerDefinition->delete();
    }
}
