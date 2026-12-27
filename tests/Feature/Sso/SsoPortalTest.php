<?php

namespace Tests\Feature\Sso;

use App\Models\SsoUserRegistration;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Passport\ClientRepository;
use Tests\TestCase;

class SsoPortalTest extends TestCase
{
    use RefreshDatabase;

    public function test_portal_shows_accessible_applications_and_resolves_launch_url(): void
    {
        $user = User::factory()->create();
        $clientRepo = app(ClientRepository::class);

        $publicApp = $clientRepo->createAuthorizationCodeGrantClient('@wisuda', ['http://wisuda.test/auth/callback']);
        $publicApp->forceFill([
            'description' => 'wisuda',
            'origin_url' => 'http://wisuda.test',
            'redirect_path' => 'auth/redirect',
            'require_registration' => false,
        ])->save();

        $registeredApp = $clientRepo->createAuthorizationCodeGrantClient('SIKADU', ['http://sikadu.test/cb']);
        $registeredApp->forceFill([
            'description' => 'akademik',
            'origin_url' => 'http://sikadu.test',
            'require_registration' => true,
        ])->save();

        SsoUserRegistration::query()->create([
            'user_id' => $user->id,
            'oauth_client_id' => (string) $registeredApp->getKey(),
        ]);

        $restrictedApp = $clientRepo->createAuthorizationCodeGrantClient('Secret App', ['http://secret.test/cb']);
        $restrictedApp->forceFill(['require_registration' => true])->save();

        $revokedApp = $clientRepo->createAuthorizationCodeGrantClient('Old App', ['http://old.test/cb']);
        $revokedApp->forceFill(['revoked' => true])->save();

        $this->actingAs($user)
            ->get(route('sso.portal.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sso/portal/index')
                ->has('applications', 2)
                ->where('applications.0.name', '@wisuda')
                ->where('applications.0.launch_url', 'http://wisuda.test/auth/redirect')
                ->has('applications.0.redirect_uris')
                ->has('applications.0.roles_count')
                ->has('baseUrl')
                ->where('applications.1.name', 'SIKADU')
                ->where('applications.1.launch_url', 'http://sikadu.test')
            );

        $this->actingAs($user)
            ->from(route('sso.portal.index'))
            ->patch(route('sso.clients.update', $publicApp), [
                'name' => '@wisuda updated',
                'redirect_uris' => ['http://wisuda.test/auth/callback'],
                'origin_url' => 'http://wisuda.test',
                'redirect_path' => 'auth/redirect',
            ])
            ->assertRedirect(route('sso.portal.index'));

        $this->actingAs($user)
            ->get(route('sso.portal.index', ['search' => 'wisuda']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('applications', 1));
    }

    public function test_user_can_toggle_unlimited_favorite_applications(): void
    {
        $user = User::factory()->create();
        $clientRepo = app(ClientRepository::class);

        $app1 = $clientRepo->createAuthorizationCodeGrantClient('App 1', ['https://app1.test/cb']);
        $app2 = $clientRepo->createAuthorizationCodeGrantClient('App 2', ['https://app2.test/cb']);
        $app3 = $clientRepo->createAuthorizationCodeGrantClient('App 3', ['https://app3.test/cb']);
        $app4 = $clientRepo->createAuthorizationCodeGrantClient('App 4', ['https://app4.test/cb']);

        $this->actingAs($user)->post(route('sso.portal.toggle-favorite', $app1))->assertRedirect(route('sso.portal.index'));
        $this->actingAs($user)->post(route('sso.portal.toggle-favorite', $app2))->assertRedirect(route('sso.portal.index'));
        $this->actingAs($user)->post(route('sso.portal.toggle-favorite', $app3))->assertRedirect(route('sso.portal.index'));
        $this->actingAs($user)->post(route('sso.portal.toggle-favorite', $app4))->assertRedirect(route('sso.portal.index'));

        $this->assertSame(4, $user->favoriteApps()->count());

        $this->actingAs($user)
            ->get(route('sso.portal.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('favoriteApps', 4));

        $this->actingAs($user)
            ->post(route('sso.portal.toggle-favorite', $app1))
            ->assertRedirect(route('sso.portal.index'));

        $this->assertSame(3, $user->favoriteApps()->count());
    }

    public function test_user_can_create_basic_website_from_portal(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->from(route('sso.portal.index'))
            ->post(route('sso.clients.store'), [
                'basic_mode' => true,
                'from_portal' => true,
                'name' => 'Portal Bookmark App',
                'description' => 'Internal link card',
            ])
            ->assertRedirect(route('sso.portal.index'));

        $this->assertDatabaseHas('oauth_clients', [
            'name' => 'Portal Bookmark App',
            'description' => 'Internal link card',
        ]);
    }
}
