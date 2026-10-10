<?php

namespace Tests\Unit;

use App\Data\Validate\FakerDefinitionData;
use App\Models\FakerDefinition;
use App\Models\ItemShort;
use App\Models\SchemaPayload;
use App\Services\FakerDefinitionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FakerDefinitionServiceTest extends TestCase
{
    use RefreshDatabase;

    private FakerDefinitionService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new FakerDefinitionService;
    }

    public function test_get_by_item_short_returns_definitions_for_specific_item_short(): void
    {
        $itemShort1 = ItemShort::factory()->create();
        $itemShort2 = ItemShort::factory()->create();

        $schema1 = SchemaPayload::factory()->for($itemShort1)->create();
        $schema2 = SchemaPayload::factory()->for($itemShort1)->create();
        $schemaOther = SchemaPayload::factory()->for($itemShort2)->create();

        $fakerDef1 = FakerDefinition::factory()->for($schema1)->create(['updated_at' => now()->subMinutes(10)]);
        $fakerDef2 = FakerDefinition::factory()->for($schema2)->create(['updated_at' => now()]);
        FakerDefinition::factory()->for($schemaOther)->create();

        $results = $this->service->getByItemShort($itemShort1->id);

        $this->assertCount(2, $results);
        $this->assertSame($fakerDef2->id, $results[0]->id);
        $this->assertSame($fakerDef1->id, $results[1]->id);
        $this->assertTrue($results->first()->relationLoaded('schemaPayload'));
    }

    public function test_store_or_update_creates_new_definition_with_direct_schema_payload_id(): void
    {
        $schema = SchemaPayload::factory()->create();

        $data = new FakerDefinitionData(
            schema_payload_id: $schema->id,
            label: 'User Mock',
            faker_fields: [
                ['key' => 'id', 'faker_method' => 'fake()->numberBetween(1, 100)'],
                ['key' => 'email', 'faker_method' => 'fake()->safeEmail()'],
            ],
            sample_output: ['id' => 1, 'email' => 'test@example.com'],
            item_count: 5,
            is_array: true
        );

        $result = $this->service->storeOrUpdate($data);

        $this->assertInstanceOf(FakerDefinition::class, $result);
        $this->assertSame($schema->id, $result->schema_payload_id);
        $this->assertSame('User Mock', $result->label);
        $this->assertSame(5, $result->item_count);
        $this->assertTrue($result->is_array);
        $this->assertStringContainsString("'id' => fake()->numberBetween(1, 100),", $result->php_code);
        $this->assertDatabaseHas('faker_definitions', ['id' => $result->id, 'label' => 'User Mock']);
    }

    public function test_store_or_update_creates_schema_payload_if_only_item_short_provided(): void
    {
        $itemShort = ItemShort::factory()->create();

        $data = [
            'item_short_id' => $itemShort->id,
            'sub_path' => '/v1/users',
            'http_method' => 'POST',
            'label' => 'Created Schema & Faker',
            'faker_fields' => [
                ['key' => 'name', 'faker_method' => 'fake()->name()'],
            ],
            'sample_output' => json_encode(['name' => 'John Doe']),
            'item_count' => 2,
            'is_array' => false,
        ];

        $result = $this->service->storeOrUpdate($data);

        $this->assertInstanceOf(FakerDefinition::class, $result);
        $this->assertNotNull($result->schema_payload_id);

        $this->assertDatabaseHas('schema_payloads', [
            'id' => $result->schema_payload_id,
            'item_short_id' => $itemShort->id,
            'sub_path' => 'v1/users',
            'http_method' => 'POST',
        ]);

        $this->assertDatabaseHas('faker_definitions', [
            'id' => $result->id,
            'label' => 'Created Schema & Faker',
            'item_count' => 2,
            'is_array' => false,
        ]);
    }

    public function test_store_or_update_updates_existing_definition_when_id_provided(): void
    {
        $fakerDef = FakerDefinition::factory()->create([
            'label' => 'Initial Label',
            'item_count' => 3,
        ]);

        $data = [
            'id' => $fakerDef->id,
            'schema_payload_id' => $fakerDef->schema_payload_id,
            'label' => 'Updated Label',
            'faker_fields' => [
                ['key' => 'title', 'faker_method' => 'fake()->sentence()'],
            ],
            'item_count' => 10,
        ];

        $result = $this->service->storeOrUpdate($data);

        $this->assertSame($fakerDef->id, $result->id);
        $this->assertSame('Updated Label', $result->label);
        $this->assertSame(10, $result->item_count);
        $this->assertDatabaseHas('faker_definitions', [
            'id' => $fakerDef->id,
            'label' => 'Updated Label',
            'item_count' => 10,
        ]);
    }

    public function test_store_or_update_updates_existing_definition_when_schema_payload_id_exists_without_id_provided(): void
    {
        $schema = SchemaPayload::factory()->create();
        $existing = FakerDefinition::factory()->for($schema)->create([
            'label' => 'Existing Label',
            'item_count' => 3,
        ]);

        $data = new FakerDefinitionData(
            id: null,
            schema_payload_id: $schema->id,
            label: 'Updated Without ID',
            faker_fields: [
                ['key' => 'status', 'faker_method' => "'success'"],
            ],
            item_count: 7,
            is_array: true,
        );

        $result = $this->service->storeOrUpdate($data);

        $this->assertSame($existing->id, $result->id);
        $this->assertSame('Updated Without ID', $result->label);
        $this->assertSame(7, $result->item_count);
        $this->assertDatabaseCount('faker_definitions', 1);
        $this->assertDatabaseHas('faker_definitions', [
            'id' => $existing->id,
            'label' => 'Updated Without ID',
            'item_count' => 7,
        ]);
    }

    public function test_generate_php_array_code_formats_correctly(): void
    {
        $fields = [
            ['key' => 'name', 'faker_method' => 'fake()->name()'],
            ['key' => 'age', 'faker_method' => 'fake()->numberBetween(18, 65)'],
        ];

        $code = $this->service->generatePhpArrayCode($fields);

        $expected = "[\n    'name' => fake()->name(),\n    'age' => fake()->numberBetween(18, 65),\n]";
        $this->assertSame($expected, $code);
    }

    public function test_sync_from_schema_payload_with_mock_faker(): void
    {
        $schema = SchemaPayload::factory()->create([
            'mock_faker' => [
                'faker_fields' => [
                    ['key' => 'product_name', 'faker_method' => 'fake()->word()'],
                    ['key' => 'price', 'fakerMethod' => 'round(fake()->randomFloat(2, 10, 100), 2)'],
                ],
                'is_array' => true,
                'item_count' => 4,
            ],
            'mock_response' => [['product_name' => 'Widget', 'price' => 19.99]],
        ]);

        $fakerDef = $this->service->syncFromSchemaPayload($schema);

        $this->assertNotNull($fakerDef);
        $this->assertSame($schema->id, $fakerDef->schema_payload_id);
        $this->assertSame(4, $fakerDef->item_count);
        $this->assertTrue($fakerDef->is_array);
        $this->assertCount(2, $fakerDef->faker_fields);
        $this->assertSame('product_name', $fakerDef->faker_fields[0]['key']);
        $this->assertSame('price', $fakerDef->faker_fields[1]['key']);
    }

    public function test_sync_from_schema_payload_with_response_schema_array_type(): void
    {
        $schema = SchemaPayload::factory()->create([
            'mock_faker' => null,
            'response_schema' => [
                'type' => 'array',
                'items' => [
                    'properties' => [
                        'id' => ['type' => 'integer'],
                        'email' => ['type' => 'string'],
                        'created_at' => ['type' => 'string'],
                    ],
                ],
            ],
            'mock_response' => null,
        ]);

        $fakerDef = $this->service->syncFromSchemaPayload($schema);

        $this->assertNotNull($fakerDef);
        $this->assertTrue($fakerDef->is_array);
        $this->assertCount(3, $fakerDef->faker_fields);
        $this->assertSame('id', $fakerDef->faker_fields[0]['key']);
        $this->assertSame('fake()->numberBetween(1, 10000)', $fakerDef->faker_fields[0]['faker_method']);
        $this->assertSame('email', $fakerDef->faker_fields[1]['key']);
        $this->assertSame('fake()->safeEmail()', $fakerDef->faker_fields[1]['faker_method']);
        $this->assertSame('created_at', $fakerDef->faker_fields[2]['key']);
        $this->assertSame('now()->toIso8601String()', $fakerDef->faker_fields[2]['faker_method']);
    }

    public function test_sync_from_schema_payload_with_response_schema_object_type(): void
    {
        $schema = SchemaPayload::factory()->create([
            'mock_faker' => null,
            'response_schema' => [
                'type' => 'object',
                'properties' => [
                    'uuid' => ['type' => 'string'],
                    'first_name' => ['type' => 'string'],
                    'is_active' => ['type' => 'boolean'],
                ],
            ],
            'mock_response' => null,
        ]);

        $fakerDef = $this->service->syncFromSchemaPayload($schema);

        $this->assertNotNull($fakerDef);
        $this->assertFalse($fakerDef->is_array);
        $this->assertCount(3, $fakerDef->faker_fields);
        $this->assertSame('fake()->uuid()', $fakerDef->faker_fields[0]['faker_method']);
        $this->assertSame('fake()->firstName()', $fakerDef->faker_fields[1]['faker_method']);
        $this->assertSame('fake()->boolean()', $fakerDef->faker_fields[2]['faker_method']);
    }

    public function test_sync_from_schema_payload_with_mock_response_list_and_object(): void
    {
        $schemaList = SchemaPayload::factory()->create([
            'mock_faker' => null,
            'response_schema' => null,
            'mock_response' => [
                ['user_id' => 10, 'website' => 'https://example.com', 'is_verified' => true],
            ],
        ]);

        $fakerDefList = $this->service->syncFromSchemaPayload($schemaList);
        $this->assertNotNull($fakerDefList);
        $this->assertTrue($fakerDefList->is_array);
        $this->assertCount(3, $fakerDefList->faker_fields);

        // Single object format
        $schemaObj = SchemaPayload::factory()->create([
            'mock_faker' => null,
            'response_schema' => null,
            'mock_response' => [
                'city' => 'Jakarta',
                'amount' => 450.5,
            ],
        ]);

        $fakerDefObj = $this->service->syncFromSchemaPayload($schemaObj);
        $this->assertNotNull($fakerDefObj);
        $this->assertFalse($fakerDefObj->is_array);
        $this->assertSame('city', $fakerDefObj->faker_fields[0]['key']);
        $this->assertSame('fake()->city()', $fakerDefObj->faker_fields[0]['faker_method']);
        $this->assertSame('amount', $fakerDefObj->faker_fields[1]['key']);
        $this->assertSame('round(fake()->randomFloat(2, 10, 1000), 2)', $fakerDefObj->faker_fields[1]['faker_method']);
    }

    public function test_sync_from_schema_payload_updates_existing_faker_definition(): void
    {
        $schema = SchemaPayload::factory()->create([
            'mock_faker' => null,
            'response_schema' => null,
            'mock_response' => ['title' => 'Sample'],
        ]);

        $fakerDef1 = $this->service->syncFromSchemaPayload($schema);
        $this->assertSame('title', $fakerDef1->faker_fields[0]['key']);

        // Update schema response and re-sync
        $schema->update(['mock_response' => ['phone' => '123456']]);
        $schema->refresh();

        $fakerDef2 = $this->service->syncFromSchemaPayload($schema);
        $this->assertSame($fakerDef1->id, $fakerDef2->id);
        $this->assertSame('phone', $fakerDef2->faker_fields[0]['key']);
        $this->assertSame('fake()->phoneNumber()', $fakerDef2->faker_fields[0]['faker_method']);
    }

    public function test_sync_from_schema_payload_returns_null_when_empty(): void
    {
        $schema = SchemaPayload::factory()->create([
            'mock_faker' => null,
            'response_schema' => null,
            'mock_response' => null,
        ]);

        $result = $this->service->syncFromSchemaPayload($schema);
        $this->assertNull($result);
    }

    public function test_infer_faker_method_matches_various_key_patterns(): void
    {
        $this->assertSame('fake()->numberBetween(1, 10000)', $this->service->inferFakerMethod('id'));
        $this->assertSame('fake()->uuid()', $this->service->inferFakerMethod('user_uuid'));
        $this->assertSame('fake()->uuid()', $this->service->inferFakerMethod('guid'));
        $this->assertSame('fake()->safeEmail()', $this->service->inferFakerMethod('user_email'));
        $this->assertSame('fake()->firstName()', $this->service->inferFakerMethod('first_name'));
        $this->assertSame('fake()->lastName()', $this->service->inferFakerMethod('lastname'));
        $this->assertSame('fake()->name()', $this->service->inferFakerMethod('author_name'));
        $this->assertSame('fake()->userName()', $this->service->inferFakerMethod('username'));
        $this->assertSame('fake()->phoneNumber()', $this->service->inferFakerMethod('phone_number'));
        $this->assertSame('fake()->streetAddress()', $this->service->inferFakerMethod('street_address'));
        $this->assertSame('fake()->city()', $this->service->inferFakerMethod('city'));
        $this->assertSame('fake()->country()', $this->service->inferFakerMethod('country'));
        $this->assertSame('fake()->postcode()', $this->service->inferFakerMethod('zip_code'));
        $this->assertSame('now()->toIso8601String()', $this->service->inferFakerMethod('created_at'));
        $this->assertSame('fake()->date()', $this->service->inferFakerMethod('birth_date'));
        $this->assertSame('fake()->time()', $this->service->inferFakerMethod('start_time'));
        $this->assertSame('fake()->sentence(3)', $this->service->inferFakerMethod('post_title'));
        $this->assertSame('fake()->paragraph(2)', $this->service->inferFakerMethod('description'));
        $this->assertSame('fake()->imageUrl(400, 400)', $this->service->inferFakerMethod('avatar_url'));
        $this->assertSame('fake()->url()', $this->service->inferFakerMethod('website_url'));
        $this->assertSame("fake()->randomElement(['active', 'pending', 'inactive'])", $this->service->inferFakerMethod('status'));
        $this->assertSame("fake()->randomElement(['admin', 'user', 'manager'])", $this->service->inferFakerMethod('role'));
        $this->assertSame('round(fake()->randomFloat(2, 10, 1000), 2)', $this->service->inferFakerMethod('total_price'));
    }

    public function test_infer_faker_method_fallback_types(): void
    {
        $this->assertSame('fake()->numberBetween(1, 1000)', $this->service->inferFakerMethod('custom_num', 'integer'));
        $this->assertSame('round(fake()->randomFloat(2, 5, 500), 2)', $this->service->inferFakerMethod('custom_rate', 'number'));
        $this->assertSame('fake()->boolean()', $this->service->inferFakerMethod('flag', 'boolean'));
        $this->assertSame('fake()->word()', $this->service->inferFakerMethod('unknown_field', 'string'));
    }

    public function test_delete_removes_faker_definition(): void
    {
        $fakerDef = FakerDefinition::factory()->create();

        $result = $this->service->delete($fakerDef);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('faker_definitions', [
            'id' => $fakerDef->id,
        ]);
    }

    public function test_generate_mock_data_from_faker_definition(): void
    {
        $fakerDef = FakerDefinition::factory()->create([
            'faker_fields' => [
                ['key' => 'id', 'faker_method' => 'numberBetween(1, 100)'],
                ['key' => 'name', 'faker_method' => 'name()'],
            ],
            'item_count' => 2,
            'is_array' => true,
        ]);

        $result = $this->service->generateMockData([
            'faker_definition_id' => $fakerDef->id,
            'item_count' => 2,
        ]);

        $this->assertTrue($result['success']);
        $this->assertArrayHasKey('data', $result);
    }

    public function test_generate_mock_data_from_schema_payload(): void
    {
        $schema = SchemaPayload::factory()->create([
            'sub_path' => 'api/products',
            'http_method' => 'GET',
            'mock_response' => [['id' => 1, 'name' => 'Widget']],
        ]);

        $result = $this->service->generateMockData([
            'schema_payload_id' => $schema->id,
            'item_count' => 2,
        ]);

        $this->assertTrue($result['success']);
    }

    public function test_generate_mock_data_fallback(): void
    {
        $result = $this->service->generateMockData([]);

        $this->assertTrue($result['success']);
        $this->assertSame('fallback', $result['source']);
        $this->assertArrayHasKey('data', $result);
    }

    public function test_generate_php_array_code_with_hierarchical_target_arrays(): void
    {
        $fields = [
            ['key' => 'status', 'faker_method' => "fake()->boolean(90) ? 'success' : 'error'"],
            ['key' => 'id', 'faker_method' => '(string) Str::uuid7()', 'parent_key' => 'data'],
            ['key' => 'kode', 'faker_method' => '$kode = strtoupper(fake()->unique()->lexify(\'???\'))', 'parent_key' => 'data'],
            ['key' => 'keterangan', 'faker_method' => 'strtolower($kode)', 'parent_key' => 'data'],
            ['key' => 'deleted_at', 'faker_method' => 'null', 'parent_key' => 'data'],
            ['key' => 'created_at', 'faker_method' => "fake()->dateTimeBetween('-2 years', '-6 months')->format('Y-m-d\\TH:i:s.u\\Z')", 'parent_key' => 'data'],
            ['key' => 'updated_at', 'faker_method' => "fake()->dateTimeBetween('-6 months', 'now')->format('Y-m-d\\TH:i:s.u\\Z')", 'parent_key' => 'data'],
            ['key' => 'jenis_tagihan', 'faker_method' => "fake()->randomElement(['Perkuliahan', 'Registrasi', 'Wisuda', 'KKN', 'Praktikum', 'Asrama'])", 'parent_key' => 'data'],
            ['key' => 'account_id', 'faker_method' => '$kode', 'parent_key' => 'data'],
            // level 1
            ['key' => 'id', 'faker_method' => '(string) Str::uuid7()', 'parent_key' => 'komponen'],
            ['key' => 'nama', 'faker_method' => "'Komponen ' . \$i . ' ' . fake()->word()", 'parent_key' => 'komponen'],
            ['key' => 'nominal', 'faker_method' => 'fake()->numberBetween(1, 50) * 100000', 'parent_key' => 'komponen'],
            // level 2
            ['key' => 'id', 'faker_method' => '(string) Str::uuid7()', 'parent_key' => 'cicilan'],
            ['key' => 'cicilan_ke', 'faker_method' => '$ke', 'parent_key' => 'cicilan'],
            ['key' => 'nominal', 'faker_method' => 'fake()->numberBetween(1, 20) * 100000', 'parent_key' => 'cicilan'],
            ['key' => 'jatuh_tempo', 'faker_method' => "fake()->dateTimeBetween('now', '+1 year')->format('Y-m-d')", 'parent_key' => 'cicilan'],
            ['key' => 'status', 'faker_method' => "fake()->randomElement(['lunas', 'belum_lunas', 'terlambat'])", 'parent_key' => 'cicilan'],
        ];

        $targetArrays = ['data', 'komponen', 'cicilan'];

        $phpCode = $this->service->generatePhpArrayCode($fields, $targetArrays, 10);

        $this->assertStringContainsString("'status'", $phpCode);
        $this->assertStringContainsString("fake()->boolean(90) ? 'success' : 'error'", $phpCode);
        $this->assertStringContainsString("'data'          => collect(range(1, 10))->map(fn () => [", $phpCode);
        $this->assertStringContainsString('// loop level 1', $phpCode);
        $this->assertStringContainsString("'komponen' => collect(range(1, fake()->numberBetween(2, 4)))->map(fn (\$i) => [", $phpCode);
        $this->assertStringContainsString('// loop level 2', $phpCode);
        $this->assertStringContainsString("'cicilan' => collect(range(1, fake()->numberBetween(1, 3)))->map(fn (\$ke) => [", $phpCode);
    }

    public function test_store_or_update_persists_target_arrays(): void
    {
        $schema = SchemaPayload::factory()->create();

        $data = [
            'schema_payload_id' => $schema->id,
            'label' => 'Nested Target Arrays',
            'faker_fields' => [
                ['key' => 'status', 'faker_method' => "'success'"],
                ['key' => 'id', 'faker_method' => '(string) Str::uuid7()', 'parent_key' => 'data'],
                ['key' => 'nama', 'faker_method' => "'Komponen ' . \$i", 'parent_key' => 'komponen'],
            ],
            'target_arrays' => ['data', 'komponen'],
        ];

        $result = $this->service->storeOrUpdate($data);

        $this->assertInstanceOf(FakerDefinition::class, $result);
        $this->assertSame(['data', 'komponen'], $result->target_arrays);
        $this->assertStringContainsString('// loop level 1', $result->php_code);
    }
}
