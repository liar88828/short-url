<?php

namespace Tests\Feature;

use App\Models\FakerDefinition;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FakerDefinitionTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private MasterUrl $masterUrl;

    private ItemShort $itemShort;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();

        $this->masterUrl = MasterUrl::create([
            'original_name' => 'Faker Test API',
            'original_url' => 'https://api.example.com/faker',
            'original_token' => 'faker_token_123',
        ]);

        $this->itemShort = ItemShort::create([
            'master_url_id' => $this->masterUrl->id,
            'short_name' => 'Faker Svc',
            'short_url' => 'faker-svc',
            'short_token' => 'token_faker',
            'allow_method' => ['GET', 'POST'],
        ]);
    }

    public function test_authenticated_user_can_store_faker_definition(): void
    {
        $schema = SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'users',
            'http_method' => 'GET',
            'label' => 'Users Faker Schema',
        ]);

        $payload = [
            'item_short_id' => $this->itemShort->id,
            'schema_payload_id' => $schema->id,
            'sub_path' => 'users',
            'http_method' => 'GET',
            'label' => 'Users Faker Schema',
            'faker_fields' => [
                ['key' => 'name', 'faker_method' => 'fake()->name()'],
                ['key' => 'email', 'faker_method' => 'fake()->safeEmail()'],
            ],
            'sample_output' => [
                ['name' => 'John Doe', 'email' => 'john@example.com'],
            ],
            'item_count' => 3,
            'is_array' => true,
        ];

        $response = $this->actingAs($this->user)
            ->post(route('faker-definitions.store'), $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('faker_definitions', [
            'schema_payload_id' => $schema->id,
            'label' => 'Users Faker Schema',
            'item_count' => 3,
            'is_array' => true,
        ]);
    }

    public function test_authenticated_user_can_update_faker_definition(): void
    {
        $schema = SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'products',
            'http_method' => 'GET',
            'label' => 'Old Label',
        ]);

        $fakerDef = FakerDefinition::create([
            'schema_payload_id' => $schema->id,
            'label' => 'Old Label',
            'faker_fields' => [
                ['key' => 'title', 'faker_method' => 'fake()->sentence()'],
            ],
            'item_count' => 5,
            'is_array' => true,
        ]);

        $response = $this->actingAs($this->user)
            ->post(route('faker-definitions.store'), [
                'id' => $fakerDef->id,
                'schema_payload_id' => $schema->id,
                'item_short_id' => $this->itemShort->id,
                'sub_path' => 'products',
                'http_method' => 'GET',
                'label' => 'Updated Label',
                'faker_fields' => [
                    ['key' => 'title', 'faker_method' => 'fake()->words(3, true)'],
                ],
                'item_count' => 10,
                'is_array' => false,
            ]);

        $response->assertRedirect();
        $fakerDef->refresh();

        $this->assertSame('Updated Label', $fakerDef->label);
        $this->assertSame(10, $fakerDef->item_count);
        $this->assertFalse($fakerDef->is_array);
    }

    public function test_authenticated_user_can_destroy_faker_definition(): void
    {
        $schema = SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'delete-faker',
            'http_method' => 'POST',
        ]);

        $fakerDef = FakerDefinition::create([
            'schema_payload_id' => $schema->id,
            'faker_fields' => [
                ['key' => 'code', 'faker_method' => 'fake()->word()'],
            ],
        ]);

        $response = $this->actingAs($this->user)
            ->delete(route('faker-definitions.destroy', $fakerDef));

        $response->assertRedirect();
        $this->assertDatabaseMissing('faker_definitions', [
            'id' => $fakerDef->id,
        ]);
    }

    public function test_authenticated_user_can_generate_mock_from_faker_definitions(): void
    {
        $schema = SchemaPayload::create([
            'item_short_id' => $this->itemShort->id,
            'sub_path' => 'billing',
            'http_method' => 'GET',
            'label' => 'Billing Schema',
        ]);

        $fakerDef = FakerDefinition::create([
            'schema_payload_id' => $schema->id,
            'label' => 'Billing Schema',
            'faker_fields' => [
                ['key' => 'id', 'faker_method' => '(string) Str::uuid()'],
                ['key' => 'kode', 'faker_method' => "fake()->unique()->numerify('###')"],
                ['key' => 'status', 'faker_method' => "'success'"],
            ],
            'item_count' => 2,
            'is_array' => true,
        ]);

        $response = $this->actingAs($this->user)
            ->postJson(route('faker-definitions.generate'), [
                'faker_definition_id' => $fakerDef->id,
            ]);

        $response->assertOk();
        $response->assertJsonStructure([
            'success',
            'source',
            'data',
        ]);
        $data = $response->json('data');
        $this->assertIsArray($data);
        $this->assertSame('success', $data['status']);
        $this->assertIsArray($data['data']);
        $this->assertCount(2, $data['data']);
        $this->assertArrayHasKey('id', $data['data'][0]);
        $this->assertArrayHasKey('kode', $data['data'][0]);
    }

    public function test_guest_cannot_store_faker_definition(): void
    {
        $response = $this->post(route('faker-definitions.store'), [
            'item_short_id' => $this->itemShort->id,
            'http_method' => 'GET',
            'faker_fields' => [
                ['key' => 'name', 'faker_method' => 'fake()->name()'],
            ],
        ]);

        $response->assertRedirect(route('login'));
    }
}
