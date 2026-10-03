<?php

namespace Tests\Feature;

use App\Data\FakerDefinitionData;
use App\Http\Controllers\FakerDefinitionController;
use App\Models\FakerDefinition;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\User;
use App\Services\DynamicMockGeneratorService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Tests\TestCase;

class FakerDefinitionControllerTest extends TestCase
{
    use RefreshDatabase;

    private FakerDefinitionController $controller;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
        $this->controller = app(FakerDefinitionController::class);
    }

    private function makeSchema(array $attributes = []): SchemaPayload
    {
        return SchemaPayload::factory()
            ->for(ItemShort::factory()->for(MasterUrl::factory()))
            ->create($attributes);
    }

    // ===== store() =====

    public function test_store_creates_faker_definition_and_returns_json(): void
    {
        $schema = $this->makeSchema();

        $data = new FakerDefinitionData(
            schema_payload_id: $schema->id,
            label: 'My Faker',
            faker_fields: [
                ['key' => 'id', 'faker_method' => 'fake()->numberBetween(1, 100)'],
                ['key' => 'email', 'faker_method' => 'fake()->safeEmail()'],
            ],
            item_count: 3,
            is_array: true,
        );

        $request = Request::create('/', 'POST', [], [], [], ['HTTP_ACCEPT' => 'application/json', 'HTTP_X_REQUESTED_WITH' => 'XMLHttpRequest']);

        $response = $this->controller->store($data, $request);

        $this->assertInstanceOf(JsonResponse::class, $response);
        $responseData = $response->getData(true);
        $this->assertArrayHasKey('faker_definition', $responseData);
        $this->assertDatabaseHas('faker_definitions', ['label' => 'My Faker']);
    }

    public function test_store_redirects_for_non_json_requests(): void
    {
        $schema = $this->makeSchema();

        $data = new FakerDefinitionData(
            schema_payload_id: $schema->id,
            label: 'Redirect Test',
            faker_fields: [
                ['key' => 'name', 'faker_method' => 'fake()->name()'],
            ],
            item_count: 1,
            is_array: false,
        );

        $request = Request::create('/', 'POST');

        $response = $this->controller->store($data, $request);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertDatabaseHas('faker_definitions', ['label' => 'Redirect Test']);
    }

    public function test_guest_cannot_store_faker_definition(): void
    {
        auth()->logout();
        $this->postJson('/faker-definitions', [])->assertUnauthorized();
    }

    // ===== generate() =====

    public function test_generate_returns_data_from_faker_definition(): void
    {
        $fakerDef = FakerDefinition::factory()->create([
            'faker_fields' => [
                ['key' => 'id', 'faker_method' => 'numberBetween(1,100)'],
                ['key' => 'name', 'faker_method' => 'name()'],
            ],
            'item_count' => 2,
            'is_array' => true,
            'sample_output' => null,
        ]);

        $request = Request::create('/', 'POST', [
            'faker_definition_id' => $fakerDef->id,
            'item_count' => 2,
        ]);

        $generator = app(DynamicMockGeneratorService::class);
        $response = $this->controller->generate($request, $generator);

        $this->assertInstanceOf(JsonResponse::class, $response);
        $data = $response->getData(true);
        $this->assertTrue($data['success']);
        $this->assertArrayHasKey('data', $data);
    }

    public function test_generate_returns_data_from_schema_payload(): void
    {
        $schema = $this->makeSchema([
            'sub_path' => 'api/products',
            'http_method' => 'GET',
            'mock_response' => [['id' => 1, 'name' => 'Widget']],
        ]);

        $request = Request::create('/', 'POST', [
            'schema_payload_id' => $schema->id,
            'item_count' => 2,
        ]);

        $generator = app(DynamicMockGeneratorService::class);
        $response = $this->controller->generate($request, $generator);

        $this->assertInstanceOf(JsonResponse::class, $response);
        $data = $response->getData(true);
        $this->assertTrue($data['success']);
    }

    public function test_generate_returns_fallback_when_no_data_found(): void
    {
        $request = Request::create('/', 'POST', []);
        $generator = app(DynamicMockGeneratorService::class);

        $response = $this->controller->generate($request, $generator);

        $this->assertInstanceOf(JsonResponse::class, $response);
        $data = $response->getData(true);
        $this->assertSame('fallback', $data['source']);
    }

    public function test_generate_returns_nested_data_from_inline_faker_fields(): void
    {
        $request = Request::create('/', 'POST', [
            'faker_fields' => [
                ['key' => 'name', 'faker_method' => 'name()'],
                ['key' => 'email', 'faker_method' => 'safeEmail()'],
            ],
            'item_count' => 2,
        ]);

        $generator = app(DynamicMockGeneratorService::class);
        $response = $this->controller->generate($request, $generator);

        $this->assertInstanceOf(JsonResponse::class, $response);
        $data = $response->getData(true);
        $this->assertTrue($data['success']);
        $this->assertArrayHasKey('data', $data);
    }

    public function test_guest_cannot_access_generate(): void
    {
        auth()->logout();
        $this->postJson('/faker-definitions/generate', [])->assertUnauthorized();
    }

    // ===== destroy() =====

    public function test_destroy_deletes_faker_definition_and_returns_json(): void
    {
        $fakerDef = FakerDefinition::factory()->create();

        $request = Request::create('/', 'DELETE', [], [], [], ['HTTP_ACCEPT' => 'application/json', 'HTTP_X_REQUESTED_WITH' => 'XMLHttpRequest']);

        $response = $this->controller->destroy($request, $fakerDef);

        $this->assertInstanceOf(JsonResponse::class, $response);
        $data = $response->getData(true);
        $this->assertSame('Faker definition berhasil dihapus.', $data['message']);
        $this->assertDatabaseMissing('faker_definitions', ['id' => $fakerDef->id]);
    }

    public function test_destroy_redirects_for_non_json_requests(): void
    {
        $fakerDef = FakerDefinition::factory()->create();
        $request = Request::create('/', 'DELETE');

        $response = $this->controller->destroy($request, $fakerDef);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertDatabaseMissing('faker_definitions', ['id' => $fakerDef->id]);
    }

    public function test_guest_cannot_destroy_faker_definition(): void
    {
        auth()->logout();
        $fakerDef = FakerDefinition::factory()->create();
        $this->delete("/faker-definitions/{$fakerDef->id}")->assertRedirect('/login');
    }
}
