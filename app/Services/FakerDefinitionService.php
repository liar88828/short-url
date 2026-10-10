<?php

namespace App\Services;

use App\Data\Validate\FakerDefinitionData;
use App\Models\FakerDefinition;
use App\Models\SchemaPayload;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;

class FakerDefinitionService
{
    public function __construct(
        public ?DynamicMockGeneratorService $dynamicMockGeneratorService = null
    ) {
        $this->dynamicMockGeneratorService ??= app(DynamicMockGeneratorService::class);
    }

    /**
     * Find a faker definition by ID, schema_payload_id, or item_short_id + sub_path + http_method.
     *
     * @param  array<string, mixed>  $params
     */
    public function findDefinition(array $params): ?FakerDefinition
    {
        $id = $params['id'] ?? $params['faker_definition_id'] ?? null;
        if ($id) {
            $fakerDef = FakerDefinition::find($id);
            if ($fakerDef) {
                return $fakerDef;
            }
        }

        $schemaPayloadId = $params['schema_payload_id'] ?? null;
        if ($schemaPayloadId) {
            $fakerDef = FakerDefinition::where('schema_payload_id', $schemaPayloadId)->first();
            if ($fakerDef) {
                return $fakerDef;
            }
        }

        $itemShortId = $params['item_short_id'] ?? null;
        if ($itemShortId) {
            $subPath = ltrim((string) ($params['sub_path'] ?? ''), '/');
            $httpMethod = strtoupper((string) ($params['http_method'] ?? 'GET'));

            return FakerDefinition::whereHas('schemaPayload', function ($q) use ($itemShortId, $subPath, $httpMethod) {
                $q->where('item_short_id', $itemShortId)
                    ->where('sub_path', $subPath)
                    ->where('http_method', $httpMethod);
            })->first();
        }

        return null;
    }

    /**
     * Generate dynamic mock JSON data based on provided request parameters, schema, or faker definition.
     *
     * @param  array<string, mixed>  $params
     * @return array<string, mixed>
     */
    public function generateMockData(array $params): array
    {
        $schemaPayloadId = $params['schema_payload_id'] ?? null;
        $fakerDefinitionId = $params['faker_definition_id'] ?? null;
        $itemShortId = $params['item_short_id'] ?? null;
        $subPath = $params['sub_path'] ?? null;
        $httpMethod = strtoupper((string) ($params['http_method'] ?? 'GET'));
        $fakerFields = $params['faker_fields'] ?? null;
        $rawSchema = $params['response_schema'] ?? null;
        $rawMock = $params['mock_response'] ?? null;

        $schemaPayload = null;
        if ($schemaPayloadId) {
            $schemaPayload = SchemaPayload::with('fakerDefinition')->find($schemaPayloadId);
        }

        if (! $schemaPayload && $itemShortId) {
            $cleanPath = ltrim((string) $subPath, '/');
            $schemaPayload = SchemaPayload::with('fakerDefinition')
                ->where('item_short_id', $itemShortId)
                ->where('sub_path', $cleanPath)
                ->where('http_method', $httpMethod)
                ->first();
        }

        $fakerDef = null;
        if ($fakerDefinitionId) {
            $fakerDef = FakerDefinition::find($fakerDefinitionId);
        }

        if (! $fakerDef && $schemaPayload) {
            $fakerDef = $schemaPayload->fakerDefinition;
        }

        if (! $fakerDef && $itemShortId) {
            $cleanPath = ltrim((string) $subPath, '/');
            $fakerDef = FakerDefinition::whereHas('schemaPayload', function ($q) use ($itemShortId, $cleanPath, $httpMethod) {
                $q->where('item_short_id', $itemShortId)
                    ->where('sub_path', $cleanPath)
                    ->where('http_method', $httpMethod);
            })->first();
        }

        $arrayCounts = $params['array_counts'] ?? null;
        $itemCount = (int) ($params['item_count'] ?? $fakerDef?->item_count ?? 3);
        if ($itemCount <= 0) {
            $itemCount = 1;
        }
        $countConfig = is_array($arrayCounts) && ! empty($arrayCounts) ? $arrayCounts : $itemCount;
        $isArray = array_key_exists('is_array', $params)
            ? (bool) $params['is_array']
            : ($fakerDef?->is_array ?? true);

        // Build fieldMap from faker_fields (client params take precedence over DB record)
        $fieldMap = [];
        $fieldsList = ! empty($fakerFields) ? $fakerFields : ($fakerDef?->faker_fields ?: []);
        foreach ($fieldsList as $f) {
            $fKey = (string) ($f['key'] ?? '');
            $parentKey = (string) ($f['parent_key'] ?? $f['parentKey'] ?? '');
            $method = (string) ($f['faker_method'] ?? $f['fakerMethod'] ?? '');
            if ($fKey !== '') {
                $fieldMap[$fKey] = $method;
                if ($parentKey !== '') {
                    $fieldMap["{$parentKey}.{$fKey}"] = $method;
                }
            }
        }

        // 1. If target structure template exists (client payload takes precedence)
        $targetStructure = $rawMock
            ?: $rawSchema
            ?: $fakerDef?->sample_output
            ?: $schemaPayload?->mock_response
            ?: $schemaPayload?->response_schema;

        if ($targetStructure) {
            $result = $this->dynamicMockGeneratorService->generateNestedFromStructure($targetStructure, $fieldMap, $countConfig);

            return [
                'success' => true,
                'source' => ! empty($rawMock) || ! empty($rawSchema)
                    ? 'form_request'
                    : ($fakerDef ? 'faker_definition_db' : ($schemaPayload ? 'schema_payload_db' : 'structure_template')),
                'label' => $fakerDef?->label ?: $schemaPayload?->label,
                'data' => $result,
            ];
        }

        // 2. If fields exist, build realistic nested response format
        if (! empty($fieldsList)) {
            $rootStatus = 'success';
            if (isset($fieldMap['status'])) {
                $rootStatus = $this->dynamicMockGeneratorService->evaluateFakerMethod($fieldMap['status'], 'status');
            }

            $items = [];
            for ($i = 0; $i < $itemCount; $i++) {
                $item = [];
                foreach ($fieldsList as $f) {
                    $k = (string) ($f['key'] ?? '');
                    $method = (string) ($f['faker_method'] ?? $f['fakerMethod'] ?? '');
                    if ($k !== 'status' && $k !== '') {
                        $item[$k] = $this->dynamicMockGeneratorService->evaluateFakerMethod($method, $k, $i);
                    }
                }
                $items[] = $item;
            }

            return [
                'success' => true,
                'source' => 'faker_fields_nested',
                'data' => [
                    'status' => $rootStatus,
                    'data' => $items,
                ],
            ];
        }

        // 3. Fallback generic generator
        return [
            'success' => true,
            'source' => 'fallback',
            'data' => [
                'status' => 'success',
                'data' => [
                    [
                        'id' => (string) Str::uuid(),
                        'kode' => '482',
                        'keterangan' => 'Quia voluptatem et.',
                        'deleted_at' => null,
                        'created_at' => now()->subDays(rand(30, 400))->toIso8601String(),
                        'updated_at' => now()->subDays(rand(1, 20))->toIso8601String(),
                        'jenis_tagihan' => 'voluptas',
                        'account_id' => '4.1.37.215',
                    ],
                ],
            ],
        ];
    }

    /**
     * Get all faker definitions for a specific item short.
     */
    public function getByItemShort(int $itemShortId): Collection
    {
        return FakerDefinition::query()
            ->whereHas('schemaPayload', function ($q) use ($itemShortId) {
                $q->where('item_short_id', $itemShortId);
            })
            ->with('schemaPayload:id,label,http_method,sub_path')
            ->orderByDesc('updated_at')
            ->get();
    }

    /**
     * Store or update a faker definition.
     *
     * @param  FakerDefinitionData|array{
     *     id?: ?int,
     *     item_short_id?: ?int|string,
     *     schema_payload_id?: ?int,
     *     label?: ?string,
     *     sub_path?: ?string,
     *     http_method?: ?string,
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

        $schemaPayloadId = $data->schema_payload_id;
        if (! $schemaPayloadId && ! empty($data->item_short_id)) {
            $subPath = ltrim((string) ($data->sub_path ?? ''), '/');
            $httpMethod = strtoupper((string) ($data->http_method ?? 'GET'));
            $schemaPayload = SchemaPayload::firstOrCreate(
                [
                    'item_short_id' => (int) $data->item_short_id,
                    'sub_path' => $subPath,
                    'http_method' => $httpMethod,
                ],
                [
                    'label' => $data->label,
                    'is_mock_enabled' => false,
                ]
            );
            $schemaPayloadId = $schemaPayload->id;
        }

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
            'schema_payload_id' => $schemaPayloadId,
            'label' => $data->label,
            'faker_fields' => $normalizedFields,
            'php_code' => $phpCode,
            'sample_output' => $sampleOutput,
            'item_count' => (int) ($data->item_count ?? 3),
            'is_array' => (bool) ($data->is_array ?? true),
        ];

        $fakerDef = null;

        if ($schemaPayloadId) {
            $fakerDef = FakerDefinition::where('schema_payload_id', $schemaPayloadId)->first();
        }

        if (! $fakerDef && ! empty($data->id)) {
            $fakerDef = FakerDefinition::find($data->id);
        }

        if ($fakerDef) {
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

        // Find existing FakerDefinition linked to this schema
        $fakerDef = FakerDefinition::where('schema_payload_id', $schemaPayload->id)->first();

        $attributes = [
            'schema_payload_id' => $schemaPayload->id,
            'label' => $schemaPayload->label ?? "Faker Definition for /{$schemaPayload->sub_path}",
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
        if (str_contains($k, 'username') || str_contains($k, 'login')) {
            return 'fake()->userName()';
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
