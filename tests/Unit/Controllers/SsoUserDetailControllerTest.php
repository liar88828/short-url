<?php

namespace Tests\Unit\Controllers;

use App\Http\Controllers\SsoUserDetailController;
use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\Role;
use App\Models\SsoUserRegistration;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Response as InertiaResponse;
use Laravel\Passport\Token;
use Tests\TestCase;

class SsoUserDetailControllerTest extends TestCase
{
    use RefreshDatabase;

    private SsoUserDetailController $controller;

    protected function setUp(): void
    {
        parent::setUp();
        $this->controller = new SsoUserDetailController;
    }

    public function test_show_and_toggle_require_password_change(): void
    {
        $user = User::factory()->create(['require_password_change' => false]);

        $response = $this->controller->show(Request::create("/sso/users/{$user->id}", 'GET'), $user);
        $this->assertInstanceOf(InertiaResponse::class, $response);

        $this->controller->toggleRequirePasswordChange($user);
        $this->assertTrue($user->fresh()->require_password_change);

        $this->controller->toggleRequirePasswordChange($user->fresh());
        $this->assertFalse($user->fresh()->require_password_change);
    }

    public function test_destroy_session_and_destroy_all_sessions(): void
    {
        $user = User::factory()->create();
        $client = OAuthClient::create([
            'name' => 'Detail Client',
            'redirect_uris' => ['http://detail.test/cb'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);

        Token::query()->forceCreate([
            'id' => 'detail-tok-1',
            'user_id' => $user->id,
            'client_id' => (string) $client->getKey(),
            'scopes' => [],
            'revoked' => false,
            'expires_at' => now()->addHour(),
        ]);

        Token::query()->forceCreate([
            'id' => 'detail-tok-2',
            'user_id' => $user->id,
            'client_id' => (string) $client->getKey(),
            'scopes' => [],
            'revoked' => false,
            'expires_at' => now()->addHour(),
        ]);

        if (Schema::hasTable('sessions')) {
            DB::table('sessions')->insert([
                'id' => 'web-sess-1',
                'user_id' => $user->id,
                'ip_address' => '127.0.0.1',
                'user_agent' => 'PHPUnit',
                'payload' => base64_encode('test'),
                'last_activity' => time(),
            ]);
        }

        $this->controller->destroySession($user, 'token:detail-tok-1');
        $this->assertTrue((bool) Token::query()->find('detail-tok-1')->revoked);
        $this->assertFalse((bool) Token::query()->find('detail-tok-2')->revoked);

        $this->controller->destroySession($user, 'web:web-sess-1');
        if (Schema::hasTable('sessions')) {
            $this->assertSame(0, DB::table('sessions')->where('id', 'web-sess-1')->count());
        }

        $this->controller->destroyAllSessions($user);
        $this->assertTrue((bool) Token::query()->find('detail-tok-2')->revoked);
    }

    public function test_registrations_and_group_memberships_crud(): void
    {
        $user = User::factory()->create();
        $client = OAuthClient::create([
            'name' => 'Reg Client',
            'redirect_uris' => ['http://reg.test/cb'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);

        $roleA = Role::factory()->create(['oauth_client_id' => (string) $client->getKey(), 'slug' => 'editor']);
        $roleB = Role::factory()->create(['oauth_client_id' => (string) $client->getKey(), 'slug' => 'viewer']);
        $group = Group::factory()->create(['slug' => 'staff']);

        $storeRegReq = Request::create("/sso/users/{$user->id}/registrations", 'POST', [
            'oauth_client_id' => (string) $client->getKey(),
            'role_ids' => [$roleA->id],
        ]);
        $this->controller->storeRegistration($storeRegReq, $user);

        /** @var SsoUserRegistration $registration */
        $registration = SsoUserRegistration::query()->where('user_id', $user->id)->firstOrFail();
        $this->assertTrue($user->roles()->whereKey($roleA->id)->exists());

        $updateRegReq = Request::create("/sso/users/{$user->id}/registrations/{$registration->id}", 'PATCH', [
            'role_ids' => [$roleB->id],
        ]);
        $this->controller->updateRegistration($updateRegReq, $user, $registration);
        $this->assertFalse($user->roles()->whereKey($roleA->id)->exists());
        $this->assertTrue($user->roles()->whereKey($roleB->id)->exists());

        $this->controller->destroyRegistration($user, $registration);
        $this->assertSame(0, SsoUserRegistration::query()->count());
        $this->assertFalse($user->roles()->whereKey($roleB->id)->exists());

        $storeGroupReq = Request::create("/sso/users/{$user->id}/memberships", 'POST', [
            'group_id' => $group->id,
        ]);
        $this->controller->storeGroupMembership($storeGroupReq, $user);
        $this->assertTrue($user->groups()->whereKey($group->id)->exists());

        $this->controller->destroyGroupMembership($user, $group);
        $this->assertFalse($user->groups()->whereKey($group->id)->exists());
    }
}
