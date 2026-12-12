<?php

namespace Tests\Feature\Sso;

use App\Models\Group;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use Tests\TestCase;

class OAuthProviderFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_authorize_request_redirects_to_login(): void
    {
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient(
            name: 'Client App',
            redirectUris: ['http://client.test/auth/callback'],
            confidential: true,
        );

        $response = $this->get('/oauth/authorize?'.http_build_query([
            'client_id' => $client->getKey(),
            'redirect_uri' => 'http://client.test/auth/callback',
            'response_type' => 'code',
            'scope' => 'roles groups',
            'state' => Str::random(40),
        ]));

        $response->assertRedirect(route('login'));
    }

    public function test_full_authorization_code_flow_returns_roles_and_groups_on_api_user(): void
    {
        $user = User::factory()->create();
        $adminRole = Role::factory()->create(['name' => 'Admin', 'slug' => 'admin']);
        $editorRole = Role::factory()->create(['name' => 'Editor', 'slug' => 'editor']);
        $engGroup = Group::factory()->create(['name' => 'Engineering', 'slug' => 'engineering']);

        $user->roles()->attach([$adminRole->id, $editorRole->id]);
        $user->groups()->attach([$engGroup->id]);

        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient(
            name: 'UAuth Client',
            redirectUris: ['http://client.test/auth/callback'],
            confidential: true,
        );
        $plainSecret = $client->plainSecret;

        $state = Str::random(40);

        $authorizeResponse = $this->actingAs($user)->get('/oauth/authorize?'.http_build_query([
            'client_id' => $client->getKey(),
            'redirect_uri' => 'http://client.test/auth/callback',
            'response_type' => 'code',
            'scope' => 'roles groups',
            'state' => $state,
        ]));

        $authorizeResponse->assertOk();
        $authorizeResponse->assertInertia(fn (Assert $page) => $page
            ->component('auth/oauth-authorize')
            ->where('client.id', (string) $client->getKey())
            ->where('client.name', 'UAuth Client')
            ->has('scopes', 2)
            ->where('request.state', $state)
        );

        $authToken = session('authToken');
        $this->assertIsString($authToken);

        $approveResponse = $this->actingAs($user)->post('/oauth/authorize', [
            'state' => $state,
            'client_id' => $client->getKey(),
            'auth_token' => $authToken,
        ]);

        $approveResponse->assertRedirect();
        $location = (string) $approveResponse->headers->get('Location');
        $this->assertStringStartsWith('http://client.test/auth/callback?', $location);

        parse_str((string) parse_url($location, PHP_URL_QUERY), $query);
        $this->assertSame($state, $query['state'] ?? null);
        $this->assertNotEmpty($query['code'] ?? null);

        $tokenResponse = $this->postJson('/oauth/token', [
            'grant_type' => 'authorization_code',
            'client_id' => $client->getKey(),
            'client_secret' => $plainSecret,
            'redirect_uri' => 'http://client.test/auth/callback',
            'code' => $query['code'],
        ]);

        $tokenResponse->assertOk();
        $accessToken = (string) $tokenResponse->json('access_token');
        $this->assertNotEmpty($accessToken);

        $userResponse = $this->withToken($accessToken)->getJson('/api/user');

        $userResponse->assertOk()->assertExactJson([
            'id' => $user->id,
            'name' => $user->name,
            'first_name' => $user->first_name,
            'last_name' => $user->last_name,
            'username' => $user->username,
            'email' => $user->email,
            'work_email' => $user->work_email,
            'mobile_phone' => $user->mobile_phone,
            'birthdate' => $user->birthdate?->toDateString(),
            'image_url' => $user->image_url,
            'email_verified_at' => $user->email_verified_at?->toIso8601String(),
            'roles' => ['admin', 'editor'],
            'groups' => ['engineering'],
        ]);
    }

    public function test_auto_approve_client_skips_consent_screen(): void
    {
        $user = User::factory()->create();

        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient(
            name: 'Trusted First Party',
            redirectUris: ['http://trusted.test/auth/callback'],
            confidential: true,
        );
        $client->forceFill(['skip_authorization' => true])->save();

        $state = Str::random(40);

        $response = $this->actingAs($user)->get('/oauth/authorize?'.http_build_query([
            'client_id' => $client->getKey(),
            'redirect_uri' => 'http://trusted.test/auth/callback',
            'response_type' => 'code',
            'scope' => 'roles groups',
            'state' => $state,
        ]));

        $response->assertRedirect();
        $location = (string) $response->headers->get('Location');
        $this->assertStringStartsWith('http://trusted.test/auth/callback?', $location);

        parse_str((string) parse_url($location, PHP_URL_QUERY), $query);
        $this->assertSame($state, $query['state'] ?? null);
        $this->assertNotEmpty($query['code'] ?? null);
    }

    public function test_api_user_respects_granted_scopes(): void
    {
        $user = User::factory()->create();
        $role = Role::factory()->create(['slug' => 'admin']);
        $group = Group::factory()->create(['slug' => 'ops']);
        $user->roles()->attach($role);
        $user->groups()->attach($group);

        Passport::actingAs($user, ['roles']);

        $this->getJson('/api/user')
            ->assertOk()
            ->assertJson([
                'id' => $user->id,
                'roles' => ['admin'],
            ])
            ->assertJsonMissingPath('groups');
    }

    public function test_unauthenticated_api_user_returns_401(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
        $this->getJson('/api/userinfo')->assertUnauthorized();
        $this->getJson('/oauth/userinfo')->assertUnauthorized();
    }

    public function test_userinfo_aliases_return_same_uauth_compatible_payload(): void
    {
        $user = User::factory()->create();
        $role = Role::factory()->create(['name' => 'Super Admin', 'slug' => 'superadmin']);
        $group = Group::factory()->create(['name' => 'Akademik', 'slug' => 'akademik']);
        $user->roles()->attach($role);
        $user->groups()->attach($group);

        Passport::actingAs($user, ['roles', 'groups']);

        $expected = [
            'id' => $user->id,
            'name' => $user->name,
            'first_name' => $user->first_name,
            'last_name' => $user->last_name,
            'username' => $user->username,
            'email' => $user->email,
            'work_email' => $user->work_email,
            'mobile_phone' => $user->mobile_phone,
            'birthdate' => $user->birthdate?->toDateString(),
            'image_url' => $user->image_url,
            'email_verified_at' => $user->email_verified_at?->toIso8601String(),
            'roles' => ['superadmin'],
            'groups' => ['akademik'],
        ];

        $this->getJson('/api/user')->assertOk()->assertExactJson($expected);
        $this->getJson('/api/userinfo')->assertOk()->assertExactJson($expected);
        $this->getJson('/oauth/userinfo')->assertOk()->assertExactJson($expected);
    }

    public function test_sso_logout_logs_out_user_and_redirects_to_allowed_client_origin(): void
    {
        $user = User::factory()->create();

        app(ClientRepository::class)->createAuthorizationCodeGrantClient(
            name: 'Wisuda Client',
            redirectUris: ['http://wisuda.test/auth/callback'],
            confidential: true,
        );

        $response = $this->actingAs($user)->get('/logout?'.http_build_query([
            'redirect_uri' => 'http://wisuda.test/',
        ]));

        $this->assertGuest();
        $response->assertRedirect('http://wisuda.test/');
    }

    public function test_sso_logout_blocks_unregistered_redirect_uri(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get('/logout?'.http_build_query([
            'redirect_uri' => 'https://evil.example/phish',
        ]));

        $this->assertGuest();
        $response->assertRedirect('/');
    }

    public function test_api_user_includes_group_inherited_roles_scoped_to_requesting_client(): void
    {
        $user = User::factory()->create();
        $clientA = app(ClientRepository::class)->createAuthorizationCodeGrantClient(
            name: 'Sicantik Baru',
            redirectUris: ['http://sicantik.test/auth/callback'],
            confidential: true,
        );
        $clientB = app(ClientRepository::class)->createAuthorizationCodeGrantClient(
            name: 'Wisuda App',
            redirectUris: ['http://wisuda.test/auth/callback'],
            confidential: true,
        );

        $roleA = Role::query()->create([
            'oauth_client_id' => (string) $clientA->getKey(),
            'name' => 'keuangan',
            'slug' => 'keuangan',
        ]);
        $roleB = Role::query()->create([
            'oauth_client_id' => (string) $clientB->getKey(),
            'name' => 'superadmin',
            'slug' => 'superadmin',
        ]);

        $group = Group::factory()->create(['name' => 'Sicantik Keuangan', 'slug' => 'sicantik-keuangan']);
        $group->roles()->attach([$roleA->id, $roleB->id]);
        $user->groups()->attach($group);

        Passport::actingAs($user, ['roles', 'groups'], client: $clientA);

        $this->getJson('/api/user')
            ->assertOk()
            ->assertJson([
                'id' => $user->id,
                'roles' => ['keuangan'],
                'groups' => ['sicantik-keuangan'],
            ])
            ->assertJsonCount(1, 'roles');
    }
}
