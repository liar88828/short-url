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

        // Normalize faker_fields keys and preserve parent_key, depth, is_array_item
        $normalizedFields = array_map(function ($field) {
            $f = [
                'key' => (string) ($field['key'] ?? ''),
                'faker_method' => (string) ($field['faker_method'] ?? $field['fakerMethod'] ?? 'fake()->word()'),
            ];
            $parent = $field['parent_key'] ?? $field['parentKey'] ?? null;
            if ($parent !== null && $parent !== '') {
                $f['parent_key'] = (string) $parent;
            }
            if (isset($field['depth'])) {
                $f['depth'] = (int) $field['depth'];
            }
            if (isset($field['is_array_item'])) {
                $f['is_array_item'] = (bool) $field['is_array_item'];
            }

            return $f;
        }, $data->faker_fields);

        $targetArrays = $data->target_arrays;
        if ($targetArrays === null) {
            $targetArrays = $this->discoverTargetArrays($normalizedFields, $sampleOutput);
        }

        $itemCount = (int) ($data->item_count ?? 3);
        $phpCode = $data->php_code ?? $this->generatePhpArrayCode($normalizedFields, $targetArrays, $itemCount);

        $attributes = [
            'schema_payload_id' => $schemaPayloadId,
            'label' => $data->label,
            'faker_fields' => $normalizedFields,
            'target_arrays' => $targetArrays,
            'php_code' => $phpCode,
            'sample_output' => $sampleOutput,
            'item_count' => $itemCount,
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
     * Generate PHP array code from normalized faker fields and optional target arrays.
     *
     * @param  array<int, array{key: string, faker_method: string, parent_key?: ?string}>  $fields
     * @param  array<mixed>|null  $targetArrays
     */
    public function generatePhpArrayCode(array $fields, ?array $targetArrays = null, int $itemCount = 10): string
    {
        $normalizedTargets = $this->normalizeTargetArrays($targetArrays, $fields, $itemCount);

        if (empty($normalizedTargets)) {
            $hasParentKey = false;
            foreach ($fields as $f) {
                if (! empty($f['parent_key'] ?? $f['parentKey'] ?? null)) {
                    $hasParentKey = true;
                    break;
                }
            }

            if (! $hasParentKey) {
                $lines = array_map(function ($field) {
                    $key = $field['key'] ?? '';
                    $method = $field['faker_method'] ?? $field['fakerMethod'] ?? 'fake()->word()';

                    return "    '{$key}' => {$method},";
                }, $fields);

                return "[\n".implode("\n", $lines)."\n]";
            }
        }

        return $this->renderNestedPhpArrayCode($fields, $normalizedTargets);
    }

    /**
     * Normalize target arrays definitions into structured loop levels.
     *
     * @param  array<mixed>|null  $targetArrays
     * @param  array<mixed>  $fields
     * @return array<int, array{key: string, parent: ?string, level: int, range: string, var: string}>
     */
    public function normalizeTargetArrays(?array $targetArrays, array $fields = [], int $itemCount = 10): array
    {
        if (empty($targetArrays)) {
            $targetArrays = $this->discoverTargetArrays($fields);
        }

        if (empty($targetArrays)) {
            return [];
        }

        $result = [];
        $index = 0;
        $prevKey = null;

        foreach ($targetArrays as $rawKey => $item) {
            if (is_string($item)) {
                $key = $item;
                $parent = $index === 0 ? null : $prevKey;
                $level = $index;
                $var = $level === 0 ? '' : ($level === 1 ? '$i' : ($level === 2 ? '$ke' : '$item'));
                $range = $level === 0 ? "1, {$itemCount}" : ($level === 1 ? '1, fake()->numberBetween(2, 4)' : '1, fake()->numberBetween(1, 3)');

                $result[] = [
                    'key' => $key,
                    'parent' => $parent,
                    'level' => $level,
                    'type' => 'array',
                    'range' => $range,
                    'var' => $var,
                ];
                $prevKey = $key;
                $index++;
            } elseif (is_array($item)) {
                $key = (string) ($item['key'] ?? $rawKey);
                $level = isset($item['level']) ? (int) $item['level'] : $index;
                $parent = array_key_exists('parent', $item) ? $item['parent'] : ($index === 0 ? null : $prevKey);
                $type = $item['type'] ?? 'array';
                $var = $item['var'] ?? ($level === 0 ? '' : ($level === 1 ? '$i' : ($level === 2 ? '$ke' : '$item')));
                $range = ($level === 0) ? "1, {$itemCount}" : (string) ($item['range'] ?? ($level === 1 ? '1, fake()->numberBetween(2, 4)' : '1, fake()->numberBetween(1, 3)'));

                $result[] = [
                    'key' => $key,
                    'parent' => $parent,
                    'level' => $level,
                    'type' => $type,
                    'range' => $range,
                    'var' => $var,
                ];
                $prevKey = $key;
                $index++;
            }
        }

        return $result;
    }

    /**
     * Auto-discover target array loop names from fields or sample output.
     *
     * @param  array<mixed>  $fields
     * @return array<int, string>
     */
    public function discoverTargetArrays(array $fields = [], mixed $sampleOutput = null): array
    {
        $discovered = [];

        // 1. From fields parent_keys
        foreach ($fields as $f) {
            $pk = $f['parent_key'] ?? $f['parentKey'] ?? null;
            if ($pk && ! in_array($pk, $discovered, true)) {
                $discovered[] = (string) $pk;
            }
        }

        if (! empty($discovered)) {
            return $discovered;
        }

        // 2. From sample output / schema
        if (is_array($sampleOutput)) {
            if (isset($sampleOutput['properties']) && is_array($sampleOutput['properties'])) {
                foreach ($sampleOutput['properties'] as $k => $p) {
                    if (is_array($p) && (($p['type'] ?? '') === 'array' || isset($p['items']))) {
                        $discovered[] = (string) $k;
                    }
                }
            } else {
                foreach ($sampleOutput as $k => $v) {
                    if (is_array($v) && array_is_list($v)) {
                        $discovered[] = (string) $k;
                    }
                }
            }
        }

        return $discovered;
    }

    /**
     * Render nested PHP array code with indentation and collect/map loops.
     *
     * @param  array<mixed>  $fields
     * @param  array<int, array{key: string, parent: ?string, level: int, range: string, var: string, type?: string}>  $targetArrays
     */
    private function renderNestedPhpArrayCode(array $fields, array $targetArrays): string
    {
        $targetsByKey = [];
        $childrenByParent = [];
        foreach ($targetArrays as $t) {
            $key = $t['key'];
            $parent = $t['parent'] ?? null;
            $targetsByKey[$key] = $t;
            $childrenByParent[$parent][] = $key;
        }

        $fieldsByParent = [];
        foreach ($fields as $f) {
            $pk = $f['parent_key'] ?? $f['parentKey'] ?? null;
            if ($pk === '') {
                $pk = null;
            }
            $fieldsByParent[$pk][] = $f;
        }

        $renderLevel = function (?string $currentParent, int $indentSpaces) use (&$renderLevel, $fieldsByParent, $childrenByParent, $targetsByKey): array {
            $lines = [];
            $pad = str_repeat(' ', $indentSpaces);
            $currFields = $fieldsByParent[$currentParent] ?? [];

            $maxKeyLen = 0;
            foreach ($currFields as $f) {
                $kLen = strlen((string) ($f['key'] ?? ''));
                if ($kLen > $maxKeyLen) {
                    $maxKeyLen = $kLen;
                }
            }

            foreach ($currFields as $f) {
                $k = (string) ($f['key'] ?? '');
                $method = (string) ($f['faker_method'] ?? $f['fakerMethod'] ?? 'fake()->word()');
                $paddedKey = str_pad("'{$k}'", max(15, $maxKeyLen + 2));
                $lines[] = "{$pad}{$paddedKey} => {$method},";
            }

            $childTargets = $childrenByParent[$currentParent] ?? [];
            foreach ($childTargets as $targetKey) {
                $target = $targetsByKey[$targetKey];
                $type = $target['type'] ?? 'array';
                $level = $target['level'] ?? 0;
                $range = $target['range'] ?? '1, 10';
                $var = $target['var'] ?? '';
                $fnSignature = $var !== '' ? "fn ({$var}) => [" : 'fn () => [';

                if ($type === 'object') {
                    $childLines = $renderLevel($targetKey, $indentSpaces + 4);
                    $inner = implode("\n", $childLines);
                    $targetPadKey = str_pad("'{$targetKey}'", max(15, $maxKeyLen + 2));
                    $lines[] = "{$pad}{$targetPadKey} => [\n{$inner}\n{$pad}],";
                } else {
                    if ($level > 0) {
                        $lines[] = '';
                        $lines[] = "{$pad}// loop level {$level}";
                    }

                    $childLines = $renderLevel($targetKey, $indentSpaces + 4);
                    $inner = implode("\n", $childLines);

                    $targetPadKey = $level === 0 ? str_pad("'{$targetKey}'", max(15, $maxKeyLen + 2)) : "'{$targetKey}'";
                    $lines[] = "{$pad}{$targetPadKey} => collect(range({$range}))->map({$fnSignature}\n{$inner}\n{$pad}])->all(),";
                }
            }

            return $lines;
        };

        $rootLines = $renderLevel(null, 4);

        return "[\n".implode("\n", $rootLines)."\n]";
    }

    /**
     * Automatically sync or create a FakerDefinition record from a SchemaPayload.
     */
    public function syncFromSchemaPayload(SchemaPayload $schemaPayload): ?FakerDefinition
    {
        $fields = [];
        $targetArrays = [];
        $isArray = true;
        $itemCount = 10;

        // 1. Check if mock_faker is present
        if (! empty($schemaPayload->mock_faker) && is_array($schemaPayload->mock_faker)) {
            $rawFields = $schemaPayload->mock_faker['faker_fields'] ?? $schemaPayload->mock_faker;
            if (is_array($rawFields) && isset($rawFields[0]['key'])) {
                foreach ($rawFields as $rf) {
                    $fields[] = [
                        'key' => (string) ($rf['key'] ?? ''),
                        'faker_method' => (string) ($rf['faker_method'] ?? $rf['fakerMethod'] ?? 'fake()->word()'),
                        'parent_key' => $rf['parent_key'] ?? $rf['parentKey'] ?? null,
                    ];
                }
                $isArray = (bool) ($schemaPayload->mock_faker['is_array'] ?? true);
                $itemCount = (int) ($schemaPayload->mock_faker['item_count'] ?? 10);
                $targetArrays = $schemaPayload->mock_faker['target_arrays'] ?? null;
            }
        }

        // 2. If no fields, infer recursively from response_schema
        if (empty($fields) && ! empty($schemaPayload->response_schema) && is_array($schemaPayload->response_schema)) {
            $extracted = $this->extractFieldsAndTargetsFromSchema($schemaPayload->response_schema);
            $fields = $extracted['fields'];
            $targetArrays = $extracted['targets'];
            $isArray = ($schemaPayload->response_schema['type'] ?? 'object') === 'array';
        }

        // 3. If still no fields, infer from mock_response template
        if (empty($fields) && ! empty($schemaPayload->mock_response)) {
            $extracted = $this->extractFieldsAndTargetsFromSample($schemaPayload->mock_response);
            $fields = $extracted['fields'];
            $targetArrays = $extracted['targets'];
            $isArray = is_array($schemaPayload->mock_response) && array_is_list($schemaPayload->mock_response);
        }

        if (empty($fields)) {
            return null;
        }

        $phpCode = $this->generatePhpArrayCode($fields, $targetArrays, $itemCount);

        // Find existing FakerDefinition linked to this schema
        $fakerDef = FakerDefinition::where('schema_payload_id', $schemaPayload->id)->first();

        $attributes = [
            'schema_payload_id' => $schemaPayload->id,
            'label' => $schemaPayload->label ?? "Faker Definition for /{$schemaPayload->sub_path}",
            'faker_fields' => $fields,
            'target_arrays' => $targetArrays,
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
     * Recursively infer a JSON Schema (draft-07 compatible) from any parsed data or structure.
     *
     * @return array<string, mixed>
     */
    public function inferJsonSchema(mixed $value): array
    {
        if ($value === null) {
            return ['type' => 'null'];
        }

        if (is_array($value)) {
            if (array_is_list($value)) {
                if (empty($value)) {
                    return [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ];
                }

                $itemSchema = $this->inferJsonSchema($value[0]);

                return [
                    'type' => 'array',
                    'items' => $itemSchema,
                    'description' => 'Array of '.count($value).' items',
                ];
            }

            $properties = [];
            $required = [];

            foreach ($value as $k => $v) {
                $properties[$k] = $this->inferJsonSchema($v);
                $required[] = (string) $k;
            }

            return [
                'type' => 'object',
                'properties' => $properties,
                'required' => $required,
            ];
        }

        if (is_int($value)) {
            return ['type' => 'integer'];
        }

        if (is_float($value)) {
            return ['type' => 'number'];
        }

        if (is_bool($value)) {
            return ['type' => 'boolean'];
        }

        if (is_string($value)) {
            if (preg_match('/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/', $value)) {
                return ['type' => 'string', 'format' => 'date-time'];
            }
            if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
                return ['type' => 'string', 'format' => 'date'];
            }
            if (preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value)) {
                return ['type' => 'string', 'format' => 'uuid'];
            }
            if (preg_match('/^https?:\/\//i', $value)) {
                return ['type' => 'string', 'format' => 'uri'];
            }
            if (filter_var($value, FILTER_VALIDATE_EMAIL)) {
                return ['type' => 'string', 'format' => 'email'];
            }

            return ['type' => 'string'];
        }

        return ['type' => 'string'];
    }

    /**
     * Generate faker_fields, target_arrays, php_code, response_schema, and sample_output directly from JSON.
     *
     * @param  string|array<string, mixed>  $json
     * @return array{
     *     response_schema: array<string, mixed>,
     *     faker_fields: array<int, array<string, mixed>>,
     *     target_arrays: array<int, mixed>,
     *     php_code: string,
     *     sample_output: mixed
     * }
     */
    public function generateFromJson(string|array $json, int $itemCount = 10): array
    {
        if (is_string($json)) {
            $cleaned = preg_replace('/,\s*([\]}])/m', '$1', $json);
            $decoded = json_decode($cleaned, true);
        } else {
            $decoded = $json;
        }
        if (! is_array($decoded)) {
            throw new \InvalidArgumentException('Invalid JSON provided.');
        }

        $schema = $this->inferJsonSchema($decoded);
        $extracted = $this->extractFieldsAndTargetsFromSample($decoded);
        $fields = $extracted['fields'];
        $targets = $extracted['targets'];
        $phpCode = $this->generatePhpArrayCode($fields, $targets, $itemCount);

        $fieldMap = [];
        foreach ($fields as $f) {
            $k = (string) ($f['key'] ?? '');
            $pk = (string) ($f['parent_key'] ?? '');
            $m = (string) ($f['faker_method'] ?? '');
            if ($k !== '') {
                if ($pk !== '') {
                    $fieldMap["{$pk}.{$k}"] = $m;
                    $fieldMap[$k] ??= $m;
                } else {
                    $fieldMap[$k] = $m;
                }
            }
        }

        $sampleOutput = $this->dynamicMockGeneratorService->generateNestedFromStructure($decoded, $fieldMap, $itemCount);

        return [
            'response_schema' => $schema,
            'faker_fields' => $fields,
            'target_arrays' => $targets,
            'php_code' => $phpCode,
            'sample_output' => $sampleOutput,
        ];
    }

    /**
     * Recursively extract all primitive leaf fields and target loop containers from a JSON Schema.
     *
     * @return array{fields: array<int, array<string, mixed>>, targets: array<int, array<string, mixed>>}
     */
    public function extractFieldsAndTargetsFromSchema(array $schema, ?string $parentTarget = null, int $level = 0): array
    {
        $fields = [];
        $targets = [];

        $type = $schema['type'] ?? 'object';
        if (is_array($type)) {
            $type = $type[0] ?? 'string';
        }

        if ($type === 'object' || isset($schema['properties'])) {
            $props = is_array($schema['properties'] ?? null) ? $schema['properties'] : [];
            foreach ($props as $key => $propSchema) {
                $p = is_array($propSchema) ? $propSchema : ['type' => 'string'];
                $pType = $p['type'] ?? 'string';
                if (is_array($pType)) {
                    $pType = $pType[0] ?? 'string';
                }

                if ($pType === 'array' || isset($p['items'])) {
                    $var = $level === 0 ? '' : ($level === 1 ? '$i' : ($level === 2 ? '$ke' : '$item'));
                    $range = $level === 0 ? '1, 10' : ($level === 1 ? '1, fake()->numberBetween(2, 4)' : '1, fake()->numberBetween(1, 3)');
                    $targets[] = [
                        'key' => (string) $key,
                        'parent' => $parentTarget,
                        'level' => $level,
                        'type' => 'array',
                        'range' => $range,
                        'var' => $var,
                    ];

                    $itemSchema = is_array($p['items'] ?? null) ? $p['items'] : ['type' => 'string'];
                    $nested = $this->extractFieldsAndTargetsFromSchema($itemSchema, (string) $key, $level + 1);
                    $fields = array_merge($fields, $nested['fields']);
                    $targets = array_merge($targets, $nested['targets']);
                } elseif ($pType === 'object' || isset($p['properties'])) {
                    $targets[] = [
                        'key' => (string) $key,
                        'parent' => $parentTarget,
                        'level' => $level,
                        'type' => 'object',
                    ];
                    $nested = $this->extractFieldsAndTargetsFromSchema($p, (string) $key, $level + 1);
                    $fields = array_merge($fields, $nested['fields']);
                    $targets = array_merge($targets, $nested['targets']);
                } else {
                    $format = $p['format'] ?? null;
                    $fieldRule = [
                        'key' => (string) $key,
                        'faker_method' => $this->inferFakerMethodWithContext((string) $key, $pType, $parentTarget, $level, $format),
                    ];
                    if ($parentTarget !== null) {
                        $fieldRule['parent_key'] = $parentTarget;
                        $fieldRule['depth'] = $level;
                        $fieldRule['is_array_item'] = true;
                    }
                    $fields[] = $fieldRule;
                }
            }
        } elseif ($type === 'array' || isset($schema['items'])) {
            $itemSchema = is_array($schema['items'] ?? null) ? $schema['items'] : ['type' => 'string'];
            $nested = $this->extractFieldsAndTargetsFromSchema($itemSchema, $parentTarget, $level);
            $fields = array_merge($fields, $nested['fields']);
            $targets = array_merge($targets, $nested['targets']);
        }

        return ['fields' => $fields, 'targets' => $targets];
    }

    /**
     * Extract fields and target arrays from mock_response sample data.
     *
     * @return array{fields: array<int, array<string, mixed>>, targets: array<int, array<string, mixed>>}
     */
    public function extractFieldsAndTargetsFromSample(mixed $sample, ?string $parentTarget = null, int $level = 0): array
    {
        $fields = [];
        $targets = [];

        if (! is_array($sample)) {
            return ['fields' => $fields, 'targets' => $targets];
        }

        if (array_is_list($sample) && ! empty($sample)) {
            $first = $sample[0];

            return $this->extractFieldsAndTargetsFromSample($first, $parentTarget, $level);
        }

        foreach ($sample as $key => $val) {
            if (is_array($val)) {
                if (array_is_list($val)) {
                    $var = $level === 0 ? '' : ($level === 1 ? '$i' : ($level === 2 ? '$ke' : '$item'));
                    $range = $level === 0 ? '1, 10' : ($level === 1 ? '1, fake()->numberBetween(2, 4)' : '1, fake()->numberBetween(1, 3)');
                    $targets[] = [
                        'key' => (string) $key,
                        'parent' => $parentTarget,
                        'level' => $level,
                        'type' => 'array',
                        'range' => $range,
                        'var' => $var,
                    ];
                    if (! empty($val) && is_array($val[0])) {
                        $nested = $this->extractFieldsAndTargetsFromSample($val[0], (string) $key, $level + 1);
                        $fields = array_merge($fields, $nested['fields']);
                        $targets = array_merge($targets, $nested['targets']);
                    }
                } else {
                    $targets[] = [
                        'key' => (string) $key,
                        'parent' => $parentTarget,
                        'level' => $level,
                        'type' => 'object',
                    ];
                    $nested = $this->extractFieldsAndTargetsFromSample($val, (string) $key, $level + 1);
                    $fields = array_merge($fields, $nested['fields']);
                    $targets = array_merge($targets, $nested['targets']);
                }
            } else {
                $format = null;
                if (is_string($val) && preg_match('/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/', $val)) {
                    $format = 'date-time';
                }

                $fieldRule = [
                    'key' => (string) $key,
                    'faker_method' => $this->inferFakerMethodWithContext((string) $key, gettype($val), $parentTarget, $level, $format),
                ];
                if ($parentTarget !== null) {
                    $fieldRule['parent_key'] = $parentTarget;
                    $fieldRule['depth'] = $level;
                    $fieldRule['is_array_item'] = true;
                }
                $fields[] = $fieldRule;
            }
        }

        return ['fields' => $fields, 'targets' => $targets];
    }

    /**
     * Context-aware Faker method inference.
     */
    public function inferFakerMethodWithContext(string $key, mixed $type = 'string', ?string $parentTarget = null, int $level = 0, ?string $format = null): string
    {
        $k = strtolower(trim($key));

        if ($k === 'status' && $parentTarget === null) {
            return "fake()->boolean(90) ? 'success' : 'error'";
        }

        if ($k === 'id') {
            if ($type === 'integer') {
                return 'fake()->numberBetween(1, 10000)';
            }

            return '(string) Str::uuid7()';
        }

        if ($k === 'kode') {
            return '$kode = strtoupper(fake()->unique()->lexify(\'???\'))';
        }

        if ($k === 'keterangan') {
            return 'strtolower($kode)';
        }

        if ($k === 'deleted_at') {
            return 'null';
        }

        if ($k === 'created_at') {
            if ($format === 'date-time') {
                return "fake()->dateTimeBetween('-2 years', '-6 months')->format('Y-m-d\TH:i:s.u\Z')";
            }

            return 'now()->toIso8601String()';
        }

        if ($k === 'updated_at') {
            if ($format === 'date-time') {
                return "fake()->dateTimeBetween('-6 months', 'now')->format('Y-m-d\TH:i:s.u\Z')";
            }

            return 'now()->toIso8601String()';
        }

        if ($k === 'jenis_tagihan') {
            return "fake()->randomElement(['Perkuliahan', 'Registrasi', 'Wisuda', 'KKN', 'Praktikum', 'Asrama'])";
        }

        if ($k === 'account_id') {
            return '$kode';
        }

        if ($k === 'nama' && $parentTarget === 'komponen') {
            return "'Komponen ' . \$i . ' ' . fake()->word()";
        }

        if ($k === 'nominal' && $parentTarget === 'komponen') {
            return 'fake()->numberBetween(1, 50) * 100000';
        }

        if ($k === 'nominal' && $parentTarget === 'cicilan') {
            return 'fake()->numberBetween(1, 20) * 100000';
        }

        if ($k === 'cicilan_ke') {
            return '$ke';
        }

        if ($k === 'jatuh_tempo') {
            return "fake()->dateTimeBetween('now', '+1 year')->format('Y-m-d')";
        }

        if ($k === 'status' && $parentTarget === 'cicilan') {
            return "fake()->randomElement(['lunas', 'belum_lunas', 'terlambat'])";
        }

        return $this->inferFakerMethod($key, $type);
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
        if (str_contains($k, 'message')) {
            return 'fake()->sentence(3)';
        }
        if ($k === 'version') {
            return "'1.0.0'";
        }
        if (str_contains($k, 'order_number')) {
            return "'ORD-' . fake()->bothify('####-????')";
        }
        if (str_contains($k, 'request_id')) {
            return "'req_' . fake()->lexify('????????')";
        }
        if (str_contains($k, 'execution_time') || str_contains($k, 'ms')) {
            return 'fake()->numberBetween(10, 500)';
        }
        if ($k === 'currency') {
            return "'IDR'";
        }
        if (str_contains($k, 'province') || str_contains($k, 'state')) {
            return 'fake()->state()';
        }
        if (str_contains($k, 'quantity') || $k === 'qty') {
            return 'fake()->numberBetween(1, 10)';
        }
        if (str_contains($k, 'price') || str_contains($k, 'amount') || str_contains($k, 'cost') || str_contains($k, 'subtotal') || str_contains($k, 'total')) {
            return 'round(fake()->randomFloat(2, 10, 1000), 2)';
        }

        if (str_contains($k, 'is_') || str_contains($k, 'has_') || $type === 'boolean' || is_bool($sampleVal)) {
            return 'fake()->boolean()';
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
