<?php

namespace Tests\Unit\Controllers\Error;

use App\Http\Controllers\Api\SsoUserController;
use App\Http\Controllers\OidcDiscoveryController;
use App\Http\Controllers\OidcJwksController;
use App\Http\Controllers\SsoLogoutController;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Laravel\Passport\Passport;
use RuntimeException;
use Tests\TestCase;

class OidcAndSsoPublicControllersErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_oidc_discovery_normalizes_trailing_slash_on_app_url(): void
    {
        config(['app.url' => 'https://idp.unwahas.test///']);

        $controller = new OidcDiscoveryController;
        $response = $controller->__invoke();

        $this->assertSame(200, $response->getStatusCode());
        $data = $response->getData(true);
        $this->assertSame(rtrim(url('/'), '/'), $data['issuer']);
    }

    public function test_oidc_jwks_controller_throws_when_signing_key_is_missing(): void
    {
        $controller = new OidcJwksController;
        $originalKeysPath = Passport::$keyPath;
        Passport::loadKeysFrom(storage_path('logs/missing-jwks-'.Str::random(6)));

        try {
            $this->expectException(RuntimeException::class);
            @$controller->__invoke();
        } finally {
            Passport::loadKeysFrom($originalKeysPath ?? storage_path());
        }
    }

    public function test_sso_logout_controller_rejects_unregistered_and_non_http_redirect_uris(): void
    {
        $controller = new SsoLogoutController;
        $user = User::factory()->create();

        Auth::guard('web')->login($user);
        $evilRequest = Request::create('/logout', 'GET', ['redirect_uri' => 'https://attacker.example/steal']);
        $evilRequest->setLaravelSession(app('session.store'));

        $response = $controller->__invoke($evilRequest);
        $this->assertSame(url('/'), $response->getTargetUrl());

        $jsRequest = Request::create('/logout', 'GET', ['redirect_uri' => 'javascript:alert(1)']);
        $jsRequest->setLaravelSession(app('session.store'));

        $jsResponse = $controller->__invoke($jsRequest);
        $this->assertSame(url('/'), $jsResponse->getTargetUrl());
    }

    public function test_sso_user_controller_omits_roles_and_groups_when_token_lacks_scopes(): void
    {
        $user = User::factory()->create();
        Passport::actingAs($user, []);

        $request = Request::create('/oauth/userinfo', 'GET');
        $request->setUserResolver(fn () => $user);

        $controller = new SsoUserController;
        $response = $controller->show($request);

        $this->assertSame(200, $response->getStatusCode());
        $payload = $response->getData(true);
        $this->assertArrayNotHasKey('roles', $payload);
        $this->assertArrayNotHasKey('groups', $payload);
    }
}
