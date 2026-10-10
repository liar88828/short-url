<?php

namespace App\Services;

use App\Models\FakerDefinition;
use App\Models\SchemaPayload;
use Faker\Factory as FakerFactory;
use Faker\Generator as FakerGenerator;
use Illuminate\Support\Str;

class DynamicMockGeneratorService
{
    private FakerGenerator $faker;

    public function __construct()
    {
        $this->faker = FakerFactory::create();
    }

    /**
     * Generate dynamic, randomized mock data for the given SchemaPayload.
     */
    public function generate(SchemaPayload $schemaPayload, ?int $itemCount = null): mixed
    {
        // 1. Try from associated FakerDefinition or mock_faker config
        $fakerDef = $schemaPayload->fakerDefinition;
        if (! $fakerDef && $schemaPayload->faker_definition_id) {
            $fakerDef = FakerDefinition::find($schemaPayload->faker_definition_id);
        }

        if ($fakerDef && ! empty($fakerDef->faker_fields)) {
            $count = $itemCount ?? $fakerDef->item_count ?: 3;
            $isArray = (bool) ($fakerDef->is_array ?? true);

            $targetStructure = $fakerDef->sample_output
                ?: $schemaPayload->response_schema
                ?: $schemaPayload->mock_response;

            if ($targetStructure) {
                $fieldMap = [];
                foreach ($fakerDef->faker_fields as $f) {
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

                $countConfig = $count;
                if (! empty($fakerDef->target_arrays)) {
                    $countConfig = [];
                    foreach ($fakerDef->target_arrays as $t) {
                        $tKey = is_array($t) ? ($t['key'] ?? '') : (string) $t;
                        if ($tKey !== '') {
                            $countConfig[$tKey] = is_array($t) && isset($t['count']) ? (int) $t['count'] : ($tKey === 'data' ? $count : 2);
                        }
                    }
                }

                $nested = $this->generateNestedFromStructure($targetStructure, $fieldMap, $countConfig);
                if ($nested !== null) {
                    return $nested;
                }
            }

            return $this->generateFromFakerFields($fakerDef->faker_fields, $count, $isArray);
        }

        if (! empty($schemaPayload->mock_faker) && is_array($schemaPayload->mock_faker)) {
            $fields = $schemaPayload->mock_faker['faker_fields'] ?? $schemaPayload->mock_faker;
            if (is_array($fields) && ! empty($fields) && isset($fields[0]['key'])) {
                $count = $itemCount ?? (int) ($schemaPayload->mock_faker['item_count'] ?? 3);
                $isArray = (bool) ($schemaPayload->mock_faker['is_array'] ?? true);

                return $this->generateFromFakerFields($fields, $count, $isArray);
            }
        }

        // 2. Try from response_schema (JSON Schema draft-07)
        if (! empty($schemaPayload->response_schema) && is_array($schemaPayload->response_schema)) {
            return $this->generateFromSchema($schemaPayload->response_schema, '', $itemCount ?? 3);
        }

        // 3. Fallback: randomize values in mock_response template
        if ($schemaPayload->mock_response !== null) {
            return $this->randomizeTemplate($schemaPayload->mock_response, $itemCount ?? 3);
        }

        // 4. Default generic dynamic mock
        return [
            'id' => $this->faker->numberBetween(1, 10000),
            'uuid' => $this->faker->uuid(),
            'name' => $this->faker->name(),
            'email' => $this->faker->safeEmail(),
            'created_at' => now()->subMinutes(rand(1, 10000))->toIso8601String(),
        ];
    }

    /**
     * Generate dynamic mock from configured faker fields.
     *
     * @param  array<int, array{key?: string, faker_method?: string, fakerMethod?: string}>  $fields
     */
    public function generateFromFakerFields(array $fields, int $count = 3, bool $isArray = true): mixed
    {
        if ($count < 1) {
            $count = 1;
        }

        if (! $isArray) {
            return $this->generateSingleItemFromFields($fields);
        }

        $items = [];
        for ($i = 0; $i < $count; $i++) {
            $items[] = $this->generateSingleItemFromFields($fields, $i);
        }

        return $items;
    }

    /**
     * Generate a single object from faker fields.
     *
     * @param  array<int, array{key?: string, faker_method?: string, fakerMethod?: string}>  $fields
     * @return array<string, mixed>
     */
    private function generateSingleItemFromFields(array $fields, int $index = 0): array
    {
        $item = [];
        foreach ($fields as $field) {
            $key = (string) ($field['key'] ?? '');
            if ($key === '') {
                continue;
            }

            $method = (string) ($field['faker_method'] ?? $field['fakerMethod'] ?? '');
            $item[$key] = $this->evaluateFakerMethod($method, $key, $index);
        }

        return $item;
    }

    /**
     * Evaluates a Faker method expression and returns the generated value.
     */
    public function evaluateFakerMethod(string $methodStr, string $fallbackKey = '', int $index = 0): mixed
    {
        $clean = trim($methodStr);

        if (str_contains($clean, 'Str::uuid7()') || $clean === '(string) Str::uuid7()') {
            return (string) Str::uuid7();
        }

        if ($clean === '(string) Str::uuid()' || str_contains($clean, 'Str::uuid()') || $clean === 'fake()->uuid()') {
            return (string) Str::uuid();
        }

        if ($clean === 'null' || $clean === 'NULL') {
            return null;
        }

        if ($clean === "'success'" || $clean === '"success"' || $clean === 'success') {
            return 'success';
        }

        if (str_contains($clean, 'boolean(90) ? \'success\' : \'error\'') || (str_contains($clean, 'boolean') && str_contains($clean, "'success'"))) {
            return rand(1, 100) <= 90 ? 'success' : 'error';
        }

        if (str_contains($clean, 'lexify')) {
            $lex = $this->faker->lexify('???');
            if (str_contains($clean, 'strtoupper')) {
                return strtoupper($lex);
            }
            if (str_contains($clean, 'strtolower')) {
                return strtolower($lex);
            }

            return $lex;
        }

        if ($clean === 'strtolower($kode)') {
            return strtolower($this->faker->lexify('???'));
        }

        if ($clean === '$kode') {
            return strtoupper($this->faker->lexify('???'));
        }

        if ($clean === '$ke' || $clean === '$i') {
            return $index + 1;
        }

        if (str_contains($clean, 'Komponen') && str_contains($clean, 'word()')) {
            return 'Komponen '.($index + 1).' '.$this->faker->word();
        }

        if (str_contains($clean, 'randomElement')) {
            if (preg_match("/randomElement\(\[(.*?)\]\)/s", $clean, $m)) {
                $rawItems = array_map(function ($item) {
                    return trim($item, " \t\n\r\0\x0B'\"");
                }, explode(',', $m[1]));
                if (! empty($rawItems)) {
                    return $this->faker->randomElement($rawItems);
                }
            }
        }

        if (str_contains($clean, 'numberBetween') && str_contains($clean, '*')) {
            if (preg_match('/numberBetween\((\d+),\s*(\d+)\)\s*\*\s*(\d+)/', $clean, $m)) {
                return rand((int) $m[1], (int) $m[2]) * (int) $m[3];
            }
        }

        if (str_contains($clean, 'dateTimeBetween') || str_contains($clean, 'dateTime') || str_contains($clean, 'toIso8601String')) {
            $format = null;
            if (preg_match("/format\(['\"](.*?)['\"]\)/", $clean, $fm)) {
                $format = $fm[1];
            }

            if (str_contains($clean, '-2 years')) {
                $dt = now()->subDays(rand(180, 720))->subHours(rand(1, 23))->subMinutes(rand(1, 59));
            } elseif (str_contains($clean, '+1 year') || str_contains($clean, '+')) {
                $dt = now()->addDays(rand(1, 365))->addHours(rand(1, 23));
            } elseif (str_contains($clean, '-6 months')) {
                $dt = now()->subDays(rand(1, 180))->subHours(rand(1, 23));
            } else {
                $dt = now()->subDays(rand(1, 30))->subHours(rand(1, 23));
            }

            if ($format !== null) {
                return $dt->format($format);
            }

            return $dt->toIso8601String();
        }

        if (preg_match("/^['\"](.*?)['\"]$/", $clean, $lm)) {
            return $lm[1];
        }

        if (str_contains($clean, "'req_'")) {
            return 'req_'.$this->faker->lexify('????????');
        }

        if (str_contains($clean, 'randomFloat')) {
            return round($this->faker->randomFloat(2, 10, 1000), 2);
        }

        if (str_contains($clean, 'bothify')) {
            if (preg_match("/bothify\(['\"](.*?)['\"]\)/", $clean, $m)) {
                $both = $this->faker->bothify($m[1]);
                if (str_contains($clean, "'ORD-'")) {
                    return 'ORD-'.$both;
                }

                return $both;
            }
        }

        if (str_contains($clean, 'numerify')) {
            if (preg_match("/numerify\(['\"](.*?)['\"]\)/", $clean, $m)) {
                return $this->faker->numerify($m[1]);
            }
        }

        if (str_contains($clean, 'sentence(3)')) {
            return $this->faker->sentence(3);
        }

        if (str_contains($clean, 'sentence')) {
            if (preg_match("/sentence\((\d+)\)/", $clean, $m)) {
                return $this->faker->sentence((int) $m[1]);
            }
        }

        if (str_contains($clean, 'word()') || $clean === 'fake()->word()') {
            if ($fallbackKey === 'jenis_tagihan' || str_contains($fallbackKey, 'jenis')) {
                return $this->faker->randomElement(['voluptas', 'spp', 'tagihan', 'ukt']);
            }

            return $this->faker->word();
        }

        $clean = preg_replace('/^fake\(\)\s*->\s*/i', '', $clean);
        $clean = preg_replace('/^\$faker\s*->\s*/i', '', (string) $clean);
        $clean = preg_replace('/^unique\(\)\s*->\s*/i', '', (string) $clean);

        // Parse method name and arguments, e.g. "numberBetween(1, 100)" or "words(3, true)"
        if (preg_match('/^([a-zA-Z0-9_]+)(?:\((.*)\))?$/s', (string) $clean, $matches)) {
            $methodName = $matches[1];
            $argsRaw = $matches[2] ?? '';

            $args = [];
            if (trim($argsRaw) !== '') {
                $parsed = @json_decode('['.$argsRaw.']', true);
                if (is_array($parsed)) {
                    $args = $parsed;
                }
            }

            // Direct call if method exists on Faker generator
            if (method_exists($this->faker, $methodName)) {
                try {
                    return $this->faker->{$methodName}(...$args);
                } catch (\Throwable) {
                    // Fallthrough to smart fallback
                }
            }
        }

        return $this->generateSmartFallback($fallbackKey, $index);
    }

    /**
     * Generate dynamic mock from a nested structure or JSON Schema, mapped with field rules.
     *
     * @param  array<string, string>  $fieldMap
     */
    public function generateNestedFromStructure(mixed $structure, array $fieldMap = [], int|array $arrayCount = 1, string $parentPath = ''): mixed
    {
        if ($structure === null) {
            return null;
        }

        if (is_string($structure)) {
            $decoded = json_decode($structure, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                return $this->generateNestedFromStructure($decoded, $fieldMap, $arrayCount, $parentPath);
            }

            return $structure;
        }

        // Check if JSON Schema draft-07
        if (is_array($structure) && (isset($structure['$schema']) || isset($structure['properties']) || (isset($structure['type']) && in_array($structure['type'], ['object', 'array'])))) {
            $type = $structure['type'] ?? 'object';
            if (is_array($type)) {
                $type = $type[0] ?? 'string';
            }

            if ($type === 'object' || isset($structure['properties'])) {
                $props = is_array($structure['properties'] ?? null) ? $structure['properties'] : [];
                $result = [];
                foreach ($props as $propKey => $propSchema) {
                    $scopedKey = $parentPath !== '' ? "{$parentPath}.{$propKey}" : (string) $propKey;
                    $p = is_array($propSchema) ? $propSchema : [];
                    $pType = $p['type'] ?? 'string';
                    if (is_array($pType)) {
                        $pType = $pType[0] ?? 'string';
                    }

                    if ($pType === 'array' || isset($p['items'])) {
                        $items = is_array($p['items'] ?? null) ? $p['items'] : [];
                        $hasExplicitCount = false;
                        if (is_array($arrayCount)) {
                            if (isset($arrayCount[$propKey])) {
                                $count = $arrayCount[$propKey];
                                $hasExplicitCount = true;
                            } elseif (isset($arrayCount[$scopedKey])) {
                                $count = $arrayCount[$scopedKey];
                                $hasExplicitCount = true;
                            } elseif (isset($arrayCount['default'])) {
                                $count = $arrayCount['default'];
                                $hasExplicitCount = true;
                            } else {
                                $count = 1;
                            }
                        } else {
                            $count = $arrayCount;
                            $hasExplicitCount = $arrayCount > 0;
                        }

                        if (! $hasExplicitCount && isset($p['description']) && preg_match('/Array of (\d+) items/i', (string) $p['description'], $m)) {
                            $count = max(1, min((int) $m[1], 500));
                        }
                        $count = max(1, min((int) $count, 500));
                        $list = [];
                        for ($i = 0; $i < $count; $i++) {
                            $list[] = $this->generateNestedFromStructure($items, $fieldMap, $arrayCount, $scopedKey);
                        }
                        $result[$propKey] = $list;
                    } elseif ($pType === 'object' || isset($p['properties'])) {
                        $result[$propKey] = $this->generateNestedFromStructure($p, $fieldMap, $arrayCount, $scopedKey);
                    } else {
                        $rule = $fieldMap[$scopedKey] ?? $fieldMap[$propKey] ?? null;
                        if ($rule !== null) {
                            $result[$propKey] = $this->evaluateFakerMethod($rule, (string) $propKey);
                        } else {
                            $schemaCount = is_array($arrayCount) ? ($arrayCount[$propKey] ?? $arrayCount[$scopedKey] ?? 1) : $arrayCount;
                            $result[$propKey] = $this->generateFromSchema($p, (string) $propKey, (int) $schemaCount);
                        }
                    }
                }

                return $result;
            }

            if ($type === 'array' || isset($structure['items'])) {
                $items = is_array($structure['items'] ?? null) ? $structure['items'] : [];
                $hasExplicitCount = false;
                if (is_array($arrayCount)) {
                    if (isset($arrayCount[''])) {
                        $count = $arrayCount[''];
                        $hasExplicitCount = true;
                    } elseif (isset($arrayCount['data'])) {
                        $count = $arrayCount['data'];
                        $hasExplicitCount = true;
                    } elseif ($parentPath !== '' && isset($arrayCount[$parentPath])) {
                        $count = $arrayCount[$parentPath];
                        $hasExplicitCount = true;
                    } elseif (isset($arrayCount['default'])) {
                        $count = $arrayCount['default'];
                        $hasExplicitCount = true;
                    } else {
                        $count = 1;
                    }
                } else {
                    $count = $arrayCount;
                    $hasExplicitCount = $arrayCount > 0;
                }

                if (! $hasExplicitCount && isset($structure['description']) && preg_match('/Array of (\d+) items/i', (string) $structure['description'], $m)) {
                    $count = max(1, min((int) $m[1], 500));
                }
                $count = max(1, min((int) $count, 500));
                $list = [];
                for ($i = 0; $i < $count; $i++) {
                    $list[] = $this->generateNestedFromStructure($items, $fieldMap, $arrayCount, $parentPath);
                }

                return $list;
            }
        }

        if (is_array($structure)) {
            // Sequential array
            if (array_is_list($structure)) {
                if (empty($structure)) {
                    return [];
                }
                $template = $structure[0];
                $count = is_array($arrayCount)
                    ? ($arrayCount[''] ?? $arrayCount['data'] ?? $arrayCount[$parentPath] ?? $arrayCount['default'] ?? (count($structure) ?: 1))
                    : ($arrayCount > 0 ? $arrayCount : (count($structure) ?: 1));
                $count = max(1, min((int) $count, 500));
                $list = [];
                for ($i = 0; $i < $count; $i++) {
                    $list[] = $this->generateNestedFromStructure($template, $fieldMap, $arrayCount, $parentPath);
                }

                return $list;
            }

            // Associative object
            $result = [];
            foreach ($structure as $k => $v) {
                $scopedKey = $parentPath !== '' ? "{$parentPath}.{$k}" : (string) $k;
                if (is_array($v)) {
                    if (array_is_list($v)) {
                        $template = ! empty($v) ? $v[0] : [];
                        $count = is_array($arrayCount)
                            ? ($arrayCount[$k] ?? $arrayCount[$scopedKey] ?? $arrayCount['default'] ?? 1)
                            : ($arrayCount > 0 ? $arrayCount : (count($v) ?: 1));
                        $count = max(1, min((int) $count, 500));
                        $list = [];
                        for ($i = 0; $i < $count; $i++) {
                            $list[] = $this->generateNestedFromStructure($template, $fieldMap, $arrayCount, $scopedKey);
                        }
                        $result[$k] = $list;
                    } else {
                        $result[$k] = $this->generateNestedFromStructure($v, $fieldMap, $arrayCount, $scopedKey);
                    }
                } else {
                    $lastParent = str_contains($parentPath, '.') ? substr($parentPath, strrpos($parentPath, '.') + 1) : $parentPath;
                    $immediateScopedKey = $lastParent !== '' ? "{$lastParent}.{$k}" : (string) $k;
                    $rule = $fieldMap[$scopedKey] ?? $fieldMap[$immediateScopedKey] ?? $fieldMap[$k] ?? null;
                    if ($rule !== null) {
                        $result[$k] = $this->evaluateFakerMethod($rule, (string) $k);
                    } else {
                        $result[$k] = $this->randomizeValue($v, (string) $k);
                    }
                }
            }

            return $result;
        }

        return $this->generateSmartFallback((string) $structure);
    }

    /**
     * Generate dynamic mock from a JSON Schema draft-07.
     *
     * @param  array<string, mixed>  $schema
     */
    public function generateFromSchema(array $schema, string $key = '', int $arrayCount = 3): mixed
    {
        $type = $schema['type'] ?? 'object';

        if (is_array($type)) {
            $type = $type[0] ?? 'string';
        }

        if ($type === 'array') {
            $count = $arrayCount > 0 ? $arrayCount : 3;
            if ($arrayCount <= 0 && isset($schema['description']) && preg_match('/Array of (\d+) items/i', (string) $schema['description'], $m)) {
                $count = min((int) $m[1], 500);
            }
            $itemsSchema = is_array($schema['items'] ?? null) ? $schema['items'] : ['type' => 'string'];
            $result = [];
            for ($i = 0; $i < $count; $i++) {
                $result[] = $this->generateFromSchema($itemsSchema, $key, $arrayCount);
            }

            return $result;
        }

        if ($type === 'object') {
            $properties = is_array($schema['properties'] ?? null) ? $schema['properties'] : [];
            $result = [];
            foreach ($properties as $propKey => $propSchema) {
                if (is_array($propSchema)) {
                    $result[$propKey] = $this->generateFromSchema($propSchema, $propKey, $arrayCount);
                } else {
                    $result[$propKey] = $this->generateSmartFallback($propKey);
                }
            }

            return $result;
        }

        if ($type === 'integer') {
            if (str_contains(strtolower($key), 'id')) {
                return $this->faker->numberBetween(1, 50000);
            }
            if (str_contains(strtolower($key), 'age')) {
                return $this->faker->numberBetween(18, 70);
            }
            if (str_contains(strtolower($key), 'year')) {
                return $this->faker->numberBetween(2015, 2026);
            }

            return $this->faker->numberBetween(1, 1000);
        }

        if ($type === 'number') {
            return round($this->faker->randomFloat(2, 5, 999), 2);
        }

        if ($type === 'boolean') {
            return $this->faker->boolean();
        }

        if ($type === 'null') {
            return null;
        }

        // String type with formats or smart key heuristics
        $format = $schema['format'] ?? null;
        if ($format === 'date-time') {
            return now()->subMinutes(rand(1, 10000))->toIso8601String();
        }
        if ($format === 'date') {
            return $this->faker->date('Y-m-d');
        }
        if ($format === 'time') {
            return $this->faker->time('H:i:s');
        }
        if ($format === 'uuid') {
            return $this->faker->uuid();
        }
        if ($format === 'email') {
            return $this->faker->safeEmail();
        }
        if ($format === 'uri' || $format === 'url') {
            return $this->faker->url();
        }

        return $this->generateSmartFallback($key);
    }

    /**
     * Randomize an existing template data structure.
     */
    public function randomizeTemplate(mixed $template, int $itemCount = 3): mixed
    {
        if (is_string($template)) {
            $decoded = json_decode($template, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                return $this->randomizeTemplate($decoded, $itemCount);
            }

            return $template;
        }

        if (! is_array($template)) {
            return $template;
        }

        // Check if sequential array of objects/items
        if (array_is_list($template)) {
            if (empty($template)) {
                return [];
            }

            $first = $template[0];
            $items = [];
            for ($i = 0; $i < $itemCount; $i++) {
                $items[] = $this->randomizeItem($first, $i);
            }

            return $items;
        }

        // Associative array / object wrapper
        $result = [];
        foreach ($template as $k => $v) {
            $lowerKey = strtolower((string) $k);

            // If key represents data items array, randomize the list
            if (in_array($lowerKey, ['data', 'items', 'results', 'records', 'rows', 'list', 'payload'], true) && is_array($v)) {
                $result[$k] = $this->randomizeTemplate($v, $itemCount);
            } elseif (in_array($lowerKey, ['status', 'message', 'code', 'success', 'version'], true)) {
                // Keep wrapper control fields intact
                $result[$k] = $v;
            } elseif (is_array($v)) {
                $result[$k] = $this->randomizeTemplate($v, $itemCount);
            } else {
                $result[$k] = $this->randomizeValue($v, (string) $k);
            }
        }

        return $result;
    }

    private function randomizeItem(mixed $item, int $index = 0): mixed
    {
        if (! is_array($item)) {
            return $this->generateSmartFallback('', $index);
        }

        $newItem = [];
        foreach ($item as $k => $v) {
            if (is_array($v)) {
                $newItem[$k] = $this->randomizeTemplate($v, 2);
            } else {
                $newItem[$k] = $this->randomizeValue($v, (string) $k, $index);
            }
        }

        return $newItem;
    }

    private function randomizeValue(mixed $currentVal, string $key, int $index = 0): mixed
    {
        if (is_int($currentVal)) {
            return str_contains(strtolower($key), 'id')
                ? $this->faker->numberBetween(1, 50000)
                : $this->faker->numberBetween(1, 1000);
        }

        if (is_float($currentVal)) {
            return round($this->faker->randomFloat(2, 5, 999), 2);
        }

        if (is_bool($currentVal)) {
            return $this->faker->boolean();
        }

        if (is_string($currentVal)) {
            return $this->generateSmartFallback($key, $index);
        }

        return $currentVal;
    }

    /**
     * Smart heuristic generator based on property/field key name.
     */
    private function generateSmartFallback(string $key, int $index = 0): mixed
    {
        $k = strtolower(trim($key));

        if ($k === 'id') {
            return $this->faker->numberBetween(1, 50000);
        }
        if (str_contains($k, 'uuid') || $k === 'guid') {
            return $this->faker->uuid();
        }
        if (str_contains($k, 'email')) {
            return $this->faker->safeEmail();
        }
        if (str_contains($k, 'first_name') || str_contains($k, 'firstname')) {
            return $this->faker->firstName();
        }
        if (str_contains($k, 'last_name') || str_contains($k, 'lastname')) {
            return $this->faker->lastName();
        }
        if (str_contains($k, 'name') || str_contains($k, 'author') || str_contains($k, 'user')) {
            return $this->faker->name();
        }
        if (str_contains($k, 'username') || str_contains($k, 'login')) {
            return $this->faker->userName();
        }
        if (str_contains($k, 'phone') || str_contains($k, 'mobile') || str_contains($k, 'tel')) {
            return $this->faker->phoneNumber();
        }
        if (str_contains($k, 'address') || str_contains($k, 'street')) {
            return $this->faker->streetAddress();
        }
        if (str_contains($k, 'city')) {
            return $this->faker->city();
        }
        if (str_contains($k, 'country')) {
            return $this->faker->country();
        }
        if (str_contains($k, 'zip') || str_contains($k, 'postal')) {
            return $this->faker->postcode();
        }
        if (str_contains($k, 'created_at') || str_contains($k, 'updated_at') || str_contains($k, 'timestamp') || str_contains($k, 'date_time')) {
            return now()->subMinutes(rand(1, 20000))->toIso8601String();
        }
        if (str_contains($k, 'date') || str_contains($k, 'birth')) {
            return $this->faker->date('Y-m-d');
        }
        if (str_contains($k, 'time')) {
            return $this->faker->time('H:i:s');
        }
        if (str_contains($k, 'title')) {
            return rtrim($this->faker->sentence(3), '.');
        }
        if (str_contains($k, 'description') || str_contains($k, 'desc') || str_contains($k, 'note') || str_contains($k, 'bio') || str_contains($k, 'summary')) {
            return $this->faker->paragraph(2);
        }
        if (str_contains($k, 'avatar') || str_contains($k, 'image') || str_contains($k, 'photo') || str_contains($k, 'thumbnail')) {
            return $this->faker->imageUrl(400, 400);
        }
        if (str_contains($k, 'url') || str_contains($k, 'link') || str_contains($k, 'website')) {
            return $this->faker->url();
        }
        if (str_contains($k, 'status')) {
            return $this->faker->randomElement(['active', 'pending', 'inactive', 'approved', 'completed']);
        }
        if (str_contains($k, 'role')) {
            return $this->faker->randomElement(['admin', 'editor', 'user', 'manager', 'viewer']);
        }
        if (str_contains($k, 'price') || str_contains($k, 'amount') || str_contains($k, 'total') || str_contains($k, 'cost') || str_contains($k, 'balance')) {
            return round($this->faker->randomFloat(2, 10, 1500), 2);
        }
        if (str_contains($k, 'gender')) {
            return $this->faker->randomElement(['male', 'female']);
        }
        if (str_contains($k, 'company')) {
            return $this->faker->company();
        }
        if (str_contains($k, 'job') || str_contains($k, 'position') || str_contains($k, 'occupation')) {
            return $this->faker->jobTitle();
        }
        if (str_contains($k, 'ip') || str_contains($k, 'ip_address')) {
            return $this->faker->ipv4();
        }
        if (str_contains($k, 'token') || str_contains($k, 'key') || str_contains($k, 'hash')) {
            return $this->faker->sha256();
        }

        return $this->faker->word();
    }
}
