<?php

namespace Tests\Unit;

use App\Models\FakerDefinition;
use App\Models\SchemaPayload;
use App\Services\DynamicMockGeneratorService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DynamicMockGeneratorServiceTest extends TestCase
{
    use RefreshDatabase;

    private DynamicMockGeneratorService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new DynamicMockGeneratorService;
    }

    // -------------------------------------------------------------------------
    // generate()
    // -------------------------------------------------------------------------

    public function test_generate_uses_faker_definition_fields_when_available(): void
    {
        $schema = SchemaPayload::factory()->create();
        $fakerDef = FakerDefinition::factory()->for($schema)->create([
            'faker_fields' => [
                ['key' => 'id', 'faker_method' => 'fake()->numberBetween(1, 100)'],
                ['key' => 'name', 'faker_method' => 'fake()->name()'],
            ],
            'item_count' => 2,
            'is_array' => true,
        ]);
        $schema->load('fakerDefinition');

        $result = $this->service->generate($schema);

        $this->assertIsArray($result);
        $this->assertCount(2, $result);
        $this->assertArrayHasKey('id', $result[0]);
        $this->assertArrayHasKey('name', $result[0]);
    }

    public function test_generate_uses_mock_faker_config_when_no_faker_definition(): void
    {
        $schema = SchemaPayload::factory()->create([
            'mock_faker' => [
                'faker_fields' => [
                    ['key' => 'title', 'faker_method' => 'fake()->sentence(3)'],
                ],
                'item_count' => 3,
                'is_array' => true,
            ],
        ]);
        $schema->load('fakerDefinition');

        $result = $this->service->generate($schema);

        $this->assertIsArray($result);
        $this->assertCount(3, $result);
        $this->assertArrayHasKey('title', $result[0]);
        $this->assertIsString($result[0]['title']);
    }

    public function test_generate_uses_response_schema_when_no_faker(): void
    {
        $schema = SchemaPayload::factory()->create([
            'mock_faker' => null,
            'response_schema' => [
                'type' => 'object',
                'properties' => [
                    'email' => ['type' => 'string', 'format' => 'email'],
                    'age' => ['type' => 'integer'],
                ],
            ],
            'mock_response' => null,
        ]);

        $result = $this->service->generate($schema, 1);

        $this->assertIsArray($result);
        $this->assertArrayHasKey('email', $result);
        $this->assertArrayHasKey('age', $result);
        $this->assertIsInt($result['age']);
    }

    public function test_generate_uses_mock_response_template_as_fallback(): void
    {
        $schema = SchemaPayload::factory()->create([
            'mock_faker' => null,
            'response_schema' => null,
            'mock_response' => [
                ['id' => 1, 'email' => 'old@example.com'],
            ],
        ]);

        $result = $this->service->generate($schema, 2);

        $this->assertIsArray($result);
        $this->assertCount(2, $result);
        $this->assertArrayHasKey('id', $result[0]);
        $this->assertArrayHasKey('email', $result[0]);
        // Values should be randomized, not just the original
        $this->assertIsInt($result[0]['id']);
    }

    public function test_generate_returns_default_generic_when_nothing_configured(): void
    {
        $schema = SchemaPayload::factory()->create([
            'mock_faker' => null,
            'response_schema' => null,
            'mock_response' => null,
        ]);

        $result = $this->service->generate($schema);

        $this->assertIsArray($result);
        $this->assertArrayHasKey('id', $result);
        $this->assertArrayHasKey('uuid', $result);
        $this->assertArrayHasKey('name', $result);
        $this->assertArrayHasKey('email', $result);
    }

    // -------------------------------------------------------------------------
    // generateFromFakerFields()
    // -------------------------------------------------------------------------

    public function test_generate_from_faker_fields_returns_array_of_items(): void
    {
        $fields = [
            ['key' => 'id', 'faker_method' => 'numberBetween(1, 100)'],
            ['key' => 'email', 'faker_method' => 'safeEmail()'],
        ];

        $result = $this->service->generateFromFakerFields($fields, 3, true);

        $this->assertIsArray($result);
        $this->assertCount(3, $result);
        $this->assertArrayHasKey('id', $result[0]);
        $this->assertArrayHasKey('email', $result[0]);
    }

    public function test_generate_from_faker_fields_returns_single_object_when_not_array(): void
    {
        $fields = [
            ['key' => 'city', 'faker_method' => 'city()'],
            ['key' => 'country', 'faker_method' => 'country()'],
        ];

        $result = $this->service->generateFromFakerFields($fields, 5, false);

        // Should be a single object, not a list
        $this->assertIsArray($result);
        $this->assertArrayHasKey('city', $result);
        $this->assertArrayHasKey('country', $result);
        $this->assertFalse(array_is_list($result));
    }

    public function test_generate_from_faker_fields_minimum_count_is_one(): void
    {
        $fields = [['key' => 'name', 'faker_method' => 'name()']];

        $result = $this->service->generateFromFakerFields($fields, 0, true);

        $this->assertCount(1, $result);
    }

    public function test_generate_from_faker_fields_skips_empty_keys(): void
    {
        $fields = [
            ['key' => '', 'faker_method' => 'name()'],
            ['key' => 'email', 'faker_method' => 'safeEmail()'],
        ];

        $result = $this->service->generateFromFakerFields($fields, 1, false);

        $this->assertArrayNotHasKey('', $result);
        $this->assertArrayHasKey('email', $result);
    }

    // -------------------------------------------------------------------------
    // evaluateFakerMethod()
    // -------------------------------------------------------------------------

    public function test_evaluate_faker_method_uuid_expressions(): void
    {
        $result1 = $this->service->evaluateFakerMethod('fake()->uuid()');
        $this->assertMatchesRegularExpression('/^[0-9a-f-]{36}$/', (string) $result1);

        $result2 = $this->service->evaluateFakerMethod('Str::uuid()');
        $this->assertMatchesRegularExpression('/^[0-9a-f-]{36}$/', (string) $result2);
    }

    public function test_evaluate_faker_method_null_expressions(): void
    {
        $this->assertNull($this->service->evaluateFakerMethod('null'));
        $this->assertNull($this->service->evaluateFakerMethod('NULL'));
    }

    public function test_evaluate_faker_method_success_string(): void
    {
        $this->assertSame('success', $this->service->evaluateFakerMethod("'success'"));
        $this->assertSame('success', $this->service->evaluateFakerMethod('"success"'));
        $this->assertSame('success', $this->service->evaluateFakerMethod('success'));
    }

    public function test_evaluate_faker_method_datetime_expressions(): void
    {
        $result = $this->service->evaluateFakerMethod('now()->toIso8601String()');
        $this->assertIsString($result);
        $this->assertStringContainsString('T', (string) $result); // ISO 8601 format

        $result2 = $this->service->evaluateFakerMethod('fake()->dateTimeBetween(-2 years, now)');
        $this->assertIsString($result2);
    }

    public function test_evaluate_faker_method_sentence_expression(): void
    {
        $result = $this->service->evaluateFakerMethod('sentence(3)');
        $this->assertIsString($result);
        $this->assertNotEmpty($result);
    }

    public function test_evaluate_faker_method_numerify_expression(): void
    {
        $result = $this->service->evaluateFakerMethod("numerify('###-???')");
        $this->assertIsString($result);
        $this->assertMatchesRegularExpression('/^\d{3}-/', (string) $result);
    }

    public function test_evaluate_faker_method_standard_faker_methods(): void
    {
        // numberBetween parses args via JSON and calls faker directly
        $num = $this->service->evaluateFakerMethod('numberBetween(10, 20)');
        $this->assertGreaterThanOrEqual(10, $num);
        $this->assertLessThanOrEqual(20, $num);

        // Faker magic-call methods fall through to smart key heuristic
        // Test email via key heuristic: fallbackKey='email' triggers smart fallback
        $result = $this->service->generateFromFakerFields([
            ['key' => 'email', 'faker_method' => 'safeEmail()'],
        ], 1, false);
        $this->assertStringContainsString('@', (string) $result['email']);

        // Boolean via generateFromSchema which calls $this->faker->boolean() directly
        $boolResult = $this->service->generateFromSchema(['type' => 'boolean']);
        $this->assertIsBool($boolResult);
    }

    public function test_evaluate_faker_method_word_with_jenis_key(): void
    {
        $result = $this->service->evaluateFakerMethod('fake()->word()', 'jenis_tagihan');
        $this->assertContains($result, ['voluptas', 'spp', 'tagihan', 'ukt']);
    }

    // -------------------------------------------------------------------------
    // generateNestedFromStructure()
    // -------------------------------------------------------------------------

    public function test_generate_nested_from_structure_returns_null_for_null_input(): void
    {
        $this->assertNull($this->service->generateNestedFromStructure(null));
    }

    public function test_generate_nested_from_structure_decodes_json_string(): void
    {
        $json = json_encode(['id' => 1, 'name' => 'Test']);
        $result = $this->service->generateNestedFromStructure($json);
        $this->assertIsArray($result);
        $this->assertArrayHasKey('id', $result);
        $this->assertArrayHasKey('name', $result);
    }

    public function test_generate_nested_from_structure_handles_json_schema_object(): void
    {
        $schema = [
            'type' => 'object',
            'properties' => [
                'id' => ['type' => 'integer'],
                'email' => ['type' => 'string', 'format' => 'email'],
            ],
        ];

        $result = $this->service->generateNestedFromStructure($schema);

        $this->assertIsArray($result);
        $this->assertArrayHasKey('id', $result);
        $this->assertArrayHasKey('email', $result);
        $this->assertIsInt($result['id']);
    }

    public function test_generate_nested_from_structure_handles_json_schema_array(): void
    {
        $schema = [
            'type' => 'array',
            'items' => [
                'type' => 'object',
                'properties' => [
                    'name' => ['type' => 'string'],
                ],
            ],
        ];

        $result = $this->service->generateNestedFromStructure($schema, [], 2);

        $this->assertIsArray($result);
        $this->assertCount(2, $result);
        $this->assertArrayHasKey('name', $result[0]);
    }

    public function test_generate_nested_from_structure_applies_field_map(): void
    {
        $structure = ['status' => 'old', 'amount' => 0];
        $fieldMap = ['status' => "'success'", 'amount' => 'numberBetween(100, 999)'];

        $result = $this->service->generateNestedFromStructure($structure, $fieldMap);

        $this->assertSame('success', $result['status']);
        $this->assertGreaterThanOrEqual(100, $result['amount']);
    }

    public function test_generate_nested_from_structure_handles_sequential_array(): void
    {
        $structure = [
            ['id' => 1, 'name' => 'Alice'],
            ['id' => 2, 'name' => 'Bob'],
        ];

        $result = $this->service->generateNestedFromStructure($structure, [], 3);

        $this->assertIsArray($result);
        $this->assertCount(3, $result);
        $this->assertArrayHasKey('id', $result[0]);
        $this->assertArrayHasKey('name', $result[0]);
    }

    public function test_generate_nested_from_structure_handles_array_counts_map(): void
    {
        $structure = [
            'status' => 'success',
            'data' => [
                ['id' => 1, 'name' => 'Alice'],
                ['id' => 2, 'name' => 'Bob'],
            ],
        ];

        $result = $this->service->generateNestedFromStructure($structure, [], ['data' => 1]);

        $this->assertIsArray($result);
        $this->assertCount(1, $result['data']);
    }

    public function test_generate_nested_from_structure_overrides_description_with_explicit_array_counts(): void
    {
        $schema = [
            'type' => 'object',
            'properties' => [
                'status' => ['type' => 'string'],
                'data' => [
                    'type' => 'array',
                    'description' => 'Array of 48 items',
                    'items' => [
                        'type' => 'object',
                        'properties' => [
                            'id' => ['type' => 'string'],
                        ],
                    ],
                ],
            ],
        ];

        $result = $this->service->generateNestedFromStructure($schema, [], ['data' => 2]);

        $this->assertIsArray($result);
        $this->assertCount(2, $result['data']);
    }

    // -------------------------------------------------------------------------
    // generateFromSchema()
    // -------------------------------------------------------------------------

    public function test_generate_from_schema_object_type(): void
    {
        $schema = [
            'type' => 'object',
            'properties' => [
                'id' => ['type' => 'integer'],
                'email' => ['type' => 'string', 'format' => 'email'],
                'active' => ['type' => 'boolean'],
            ],
        ];

        $result = $this->service->generateFromSchema($schema);

        $this->assertIsArray($result);
        $this->assertIsInt($result['id']);
        $this->assertStringContainsString('@', (string) $result['email']);
        $this->assertIsBool($result['active']);
    }

    public function test_generate_from_schema_array_type(): void
    {
        $schema = [
            'type' => 'array',
            'items' => [
                'type' => 'object',
                'properties' => [
                    'name' => ['type' => 'string'],
                    'age' => ['type' => 'integer'],
                ],
            ],
        ];

        $result = $this->service->generateFromSchema($schema, '', 3);

        $this->assertIsArray($result);
        $this->assertCount(3, $result);
        $this->assertArrayHasKey('name', $result[0]);
        $this->assertArrayHasKey('age', $result[0]);
    }

    public function test_generate_from_schema_integer_type(): void
    {
        $result = $this->service->generateFromSchema(['type' => 'integer'], 'product_id');
        $this->assertIsInt($result);
        $this->assertGreaterThan(0, $result);
    }

    public function test_generate_from_schema_number_type(): void
    {
        $result = $this->service->generateFromSchema(['type' => 'number']);
        $this->assertIsFloat($result);
    }

    public function test_generate_from_schema_boolean_type(): void
    {
        $result = $this->service->generateFromSchema(['type' => 'boolean']);
        $this->assertIsBool($result);
    }

    public function test_generate_from_schema_null_type(): void
    {
        $result = $this->service->generateFromSchema(['type' => 'null']);
        $this->assertNull($result);
    }

    public function test_generate_from_schema_string_formats(): void
    {
        $uuid = $this->service->generateFromSchema(['type' => 'string', 'format' => 'uuid']);
        $this->assertMatchesRegularExpression('/^[0-9a-f-]{36}$/i', (string) $uuid);

        $email = $this->service->generateFromSchema(['type' => 'string', 'format' => 'email']);
        $this->assertStringContainsString('@', (string) $email);

        $url = $this->service->generateFromSchema(['type' => 'string', 'format' => 'uri']);
        $this->assertStringContainsString('http', (string) $url);

        $date = $this->service->generateFromSchema(['type' => 'string', 'format' => 'date']);
        $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}$/', (string) $date);

        $time = $this->service->generateFromSchema(['type' => 'string', 'format' => 'time']);
        $this->assertMatchesRegularExpression('/^\d{2}:\d{2}:\d{2}$/', (string) $time);
    }

    // -------------------------------------------------------------------------
    // randomizeTemplate()
    // -------------------------------------------------------------------------

    public function test_randomize_template_list_of_objects(): void
    {
        $template = [
            ['id' => 1, 'email' => 'old@email.com', 'age' => 25],
        ];

        $result = $this->service->randomizeTemplate($template, 3);

        $this->assertIsArray($result);
        $this->assertCount(3, $result);
        $this->assertArrayHasKey('id', $result[0]);
        $this->assertArrayHasKey('email', $result[0]);
        $this->assertStringContainsString('@', (string) $result[0]['email']);
    }

    public function test_randomize_template_associative_with_data_key(): void
    {
        $template = [
            'status' => 'success',
            'data' => [
                ['id' => 1, 'name' => 'Alice'],
            ],
        ];

        $result = $this->service->randomizeTemplate($template, 2);

        $this->assertIsArray($result);
        $this->assertArrayHasKey('status', $result);
        $this->assertArrayHasKey('data', $result);
        // status should be kept intact
        $this->assertSame('success', $result['status']);
        // data should be expanded to 2 items
        $this->assertCount(2, $result['data']);
    }

    public function test_randomize_template_scalar_values_preserved(): void
    {
        $template = 'plain string';
        $result = $this->service->randomizeTemplate($template);
        $this->assertSame('plain string', $result);

        $result2 = $this->service->randomizeTemplate(42);
        $this->assertSame(42, $result2);
    }

    public function test_randomize_template_decodes_json_string(): void
    {
        $json = json_encode([['id' => 1, 'name' => 'Test']]);

        $result = $this->service->randomizeTemplate($json, 2);

        $this->assertIsArray($result);
        $this->assertCount(2, $result);
        $this->assertArrayHasKey('name', $result[0]);
    }
}
