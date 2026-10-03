<?php

namespace Tests\Feature;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterUrlCrudTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsUser(): static
    {
        return $this->actingAs(User::factory()->create());
    }

    // ===== Index =====

    public function test_guest_cannot_access_index(): void
    {
        $this->get('/master-urls')->assertRedirect('/login');
    }

    public function test_authenticated_user_can_view_index(): void
    {
        MasterUrl::factory()
            ->has(ItemShort::factory()->count(2), 'itemShorts')
            ->count(3)
            ->create();

        $this->actingAsUser()
            ->get('/master-urls')
            ->assertOk();
    }

    // ===== Create =====

    public function test_authenticated_user_can_view_create_form(): void
    {
        $this->actingAsUser()
            ->get('/master-urls/create')
            ->assertOk();
    }

    // ===== Store =====

    public function test_authenticated_user_can_create_master_url(): void
    {
        $data = [
            'original_name' => 'Backend API Testing',
            'original_url' => 'https://api.example.com/v1',
            'original_token' => 'secret-target-token-12345',
        ];

        $this->actingAsUser()
            ->post('/master-urls', $data)
            ->assertRedirect('/master-urls');

        $this->assertDatabaseHas('master_urls', [
            'original_name' => 'Backend API Testing',
            'original_url' => 'https://api.example.com/v1',
            'original_token' => 'secret-target-token-12345',
        ]);
    }

    public function test_store_requires_all_fields(): void
    {
        $this->actingAsUser()
            ->post('/master-urls', [])
            ->assertSessionHasErrors(['original_name', 'original_url', 'original_token']);
    }

    // ===== Edit =====

    public function test_authenticated_user_can_view_edit_form(): void
    {
        $master = MasterUrl::factory()->create();

        $this->actingAsUser()
            ->get("/master-urls/{$master->id}/edit")
            ->assertOk();
    }

    // ===== Update =====

    public function test_authenticated_user_can_update_master_url(): void
    {
        $master = MasterUrl::factory()->create();

        $this->actingAsUser()
            ->put("/master-urls/{$master->id}", [
                'original_name' => 'Updated Backend Name',
                'original_url' => 'https://updated.example.com',
                'original_token' => 'new-secret-token',
            ])
            ->assertRedirect('/master-urls');

        $this->assertDatabaseHas('master_urls', [
            'id' => $master->id,
            'original_name' => 'Updated Backend Name',
            'original_url' => 'https://updated.example.com',
        ]);
    }

    // ===== Destroy =====

    public function test_authenticated_user_can_delete_master_url(): void
    {
        $master = MasterUrl::factory()->create();

        $this->actingAsUser()
            ->delete("/master-urls/{$master->id}")
            ->assertRedirect('/master-urls');

        $this->assertDatabaseMissing('master_urls', ['id' => $master->id]);
    }
}
