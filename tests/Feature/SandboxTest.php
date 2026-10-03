<?php

namespace Tests\Feature;

use App\Http\Controllers\SandboxController;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Response;
use Tests\TestCase;

class SandboxTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_sandbox(): void
    {
        $this->get('/sandbox')->assertRedirect('/login');
    }

    public function test_authenticated_user_can_access_sandbox(): void
    {
        $user = User::factory()->create();

        $master = MasterUrl::factory()->create();
        ItemShort::factory()->create(['master_url_id' => $master->id]);

        $this->actingAs($user)
            ->get('/sandbox')
            ->assertOk();

        $controller = app(SandboxController::class);
        $response = $controller->index();
        $this->assertInstanceOf(Response::class, $response);
    }
}
