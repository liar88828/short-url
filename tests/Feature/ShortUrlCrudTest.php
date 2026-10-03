<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ShortUrlCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_short_urls_legacy_route_redirects_to_master_urls(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get('/short-urls')
            ->assertRedirect('/master-urls');
    }
}
