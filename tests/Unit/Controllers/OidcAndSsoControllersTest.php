<?php

namespace Tests\Unit\Controllers;

use App\Http\Controllers\Api\SsoUserController;
use App\Http\Controllers\OidcDiscoveryController;
use App\Http\Controllers\OidcJwksController;
use App\Http\Controllers\SsoLogoutController;
use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Laravel\Passport\Passport;
use Tests\TestCase;

class OidcAndSsoControllersTest extends TestCase
{
    use RefreshDatabase;

    public function test_oidc_discovery_and_jwks_controllers_invoke(): void
    {
        $discoveryController = new OidcDiscoveryController;
        $discovery = $discoveryController->__invoke();
        $this->assertSame(200, $discovery->getStatusCode());
        $discoveryData = $discovery->getData(true);
        $this->assertSame(rtrim(url('/'), '/'), $discoveryData['issuer']);
        $this->assertSame(['RS256'], $discoveryData['id_token_signing_alg_values_supported']);

        $jwksController = new OidcJwksController;
        $jwks = $jwksController->__invoke();
        $this->assertSame(200, $jwks->getStatusCode());
        $jwksData = $jwks->getData(true);
        $this->assertSame('RSA', $jwksData['keys'][0]['kty']);
    }

    public function test_sso_user_controller_show_returns_profile_roles_and_groups(): void
    {
        $client = OAuthClient::create([
            'name' => 'Portal Client',
            'redirect_uris' => ['http://portal.test/callback'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);

        $user = User::factory()->create([
            'first_name' => 'Budi',
            'last_name' => 'Santoso',
            'username' => 'budi',
        ]);

        $role = Role::factory()->create([
            'oauth_client_id' => (string) $client->getKey(),
            'slug' => 'mahasiswa',
        ]);
        $group = Group::factory()->create(['slug' => 'teknik']);
        $user->roles()->attach($role->id);
        $user->groups()->attach($group->id, ['uuid' => Str::uuid7()->toString()]);

        Passport::actingAs($user, ['roles', 'groups']);
        $request = Request::create('/oauth/userinfo', 'GET');
        $request->setUserResolver(fn () => $user);

        $controller = new SsoUserController;
        $response = $controller->show($request);

        $this->assertSame(200, $response->getStatusCode());
        $data = $response->getData(true);
        $this->assertSame($user->email, $data['email']);
        $this->assertContains('mahasiswa', $data['roles']);
        $this->assertContains('teknik', $data['groups']);
    }

    public function test_sso_logout_controller_invoke_validates_allowed_origins(): void
    {
        $user = User::factory()->create();
        OAuthClient::create([
            'name' => 'Trusted Client',
            'origin_url' => 'https://app.unwahas.ac.id',
            'redirect_uris' => ['https://app.unwahas.ac.id/callback'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);

        Auth::guard('web')->login($user);
        $requestAllowed = Request::create('/logout', 'GET', ['redirect_uri' => 'https://app.unwahas.ac.id/done']);
        $requestAllowed->setLaravelSession(app('session.store'));

        $controller = new SsoLogoutController;
        $responseAllowed = $controller->__invoke($requestAllowed);

        $this->assertSame('https://app.unwahas.ac.id/done', $responseAllowed->getTargetUrl());
        $this->assertFalse(Auth::guard('web')->check());

        Auth::guard('web')->login($user);
        $requestBlocked = Request::create('/logout', 'GET', ['redirect_uri' => 'https://evil.example.com/phish']);
        $requestBlocked->setLaravelSession(app('session.store'));

        $responseBlocked = $controller->__invoke($requestBlocked);
        $this->assertSame(url('/'), $responseBlocked->getTargetUrl());
    }
}
