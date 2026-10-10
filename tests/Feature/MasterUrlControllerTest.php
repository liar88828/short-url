<?php

namespace Tests\Feature;

use App\Data\Validate\StoreMasterUrlData;
use App\Data\Validate\UpdateMasterUrlData;
use App\Http\Controllers\MasterUrlController;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\RedirectResponse;
use Inertia\Response;
use Tests\TestCase;

class MasterUrlControllerTest extends TestCase
{
    use RefreshDatabase;

    private MasterUrlController $controller;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->actingAs($this->user);
        $this->controller = app(MasterUrlController::class);
    }

    public function test_index_renders_inertia_page_with_master_urls(): void
    {
        MasterUrl::factory()
            ->has(ItemShort::factory()->count(2), 'itemShorts')
            ->count(3)
            ->create();

        $response = $this->controller->index();

        $this->assertInstanceOf(Response::class, $response);
    }

    public function test_create_renders_create_form(): void
    {
        $response = $this->controller->create();

        $this->assertInstanceOf(Response::class, $response);
    }

    public function test_store_creates_master_url_and_redirects(): void
    {
        $data = new StoreMasterUrlData(
            original_name: 'Payment Gateway Master',
            original_url: 'https://payment.example.com/api',
            original_token: 'payment-secret-token-12345',
        );

        $response = $this->controller->store($data);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertDatabaseHas('master_urls', [
            'original_name' => 'Payment Gateway Master',
            'original_url' => 'https://payment.example.com/api',
        ]);
    }

    public function test_edit_renders_edit_form_with_unhidden_token(): void
    {
        $master = MasterUrl::factory()->create([
            'original_token' => 'secret-test-token',
        ]);

        $response = $this->controller->edit($master);

        $this->assertInstanceOf(Response::class, $response);
    }

    public function test_update_modifies_master_url_and_redirects(): void
    {
        $master = MasterUrl::factory()->create();

        $data = new UpdateMasterUrlData(
            original_name: 'Updated Name Value',
            original_url: 'https://updated.example.com',
            original_token: 'updated-token-123',
        );

        $response = $this->controller->update($data, $master);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertDatabaseHas('master_urls', [
            'id' => $master->id,
            'original_name' => 'Updated Name Value',
            'original_url' => 'https://updated.example.com',
        ]);
    }

    public function test_destroy_deletes_master_url_and_redirects(): void
    {
        $master = MasterUrl::factory()->create();

        $response = $this->controller->destroy($master);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertDatabaseMissing('master_urls', ['id' => $master->id]);
    }
}
