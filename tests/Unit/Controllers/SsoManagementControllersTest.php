<?php

namespace Tests\Unit\Controllers;

use App\Http\Controllers\SsoAccessControlController;
use App\Http\Controllers\SsoClientController;
use App\Http\Controllers\SsoPopularAppsController;
use App\Http\Controllers\SsoPortalController;
use App\Http\Controllers\SsoUserManagementController;
use App\Http\Requests\Sso\SyncUserAccessRequest;
use App\Http\Requests\Sso\UpsertGroupRequest;
use App\Http\Requests\Sso\UpsertRoleRequest;
use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\Role;
use App\Models\SsoLoginLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Routing\Route;
use Laravel\Passport\Token;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Tests\TestCase;

class SsoManagementControllersTest extends TestCase
{
    use RefreshDatabase;

    public function test_access_control_controller_role_group_and_sync_methods(): void
    {
        $actor = User::factory()->create();
        $target = User::factory()->create();
        $controller = new SsoAccessControlController;

        $storeRoleReq = UpsertRoleRequest::create('/sso/roles', 'POST', [
            'name' => 'Reviewer',
            'slug' => 'reviewer',
            'description' => 'Can review',
        ]);
        $storeRoleReq->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->storeRole($storeRoleReq);

        $role = Role::query()->where('slug', 'reviewer')->firstOrFail();

        $updateRoleReq = UpsertRoleRequest::create("/sso/roles/{$role->id}", 'PATCH', [
            'name' => 'Reviewer Lead',
            'slug' => 'reviewer',
            'description' => 'Lead',
        ]);
        $routeRole = (new Route('PATCH', 'sso/roles/{role}', []))->bind($updateRoleReq);
        $routeRole->setParameter('role', $role);
        $updateRoleReq->setRouteResolver(fn () => $routeRole)->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->updateRole($updateRoleReq, $role);
        $this->assertSame('Reviewer Lead', $role->fresh()->name);

        $storeGroupReq = UpsertGroupRequest::create('/sso/groups', 'POST', [
            'name' => 'Engineering',
            'slug' => 'engineering',
            'description' => 'Eng team',
        ]);
        $storeGroupReq->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->storeGroup($storeGroupReq);

        $group = Group::query()->where('slug', 'engineering')->firstOrFail();

        $updateGroupReq = UpsertGroupRequest::create("/sso/groups/{$group->id}", 'PATCH', [
            'name' => 'Platform Engineering',
            'slug' => 'engineering',
            'description' => 'Platform team',
        ]);
        $routeGroup = (new Route('PATCH', 'sso/groups/{group}', []))->bind($updateGroupReq);
        $routeGroup->setParameter('group', $group);
        $updateGroupReq->setRouteResolver(fn () => $routeGroup)->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->updateGroup($updateGroupReq, $group);
        $this->assertSame('Platform Engineering', $group->fresh()->name);

        $syncReq = SyncUserAccessRequest::create("/sso/users/{$target->id}/access", 'PUT', [
            'role_ids' => [$role->id],
            'group_ids' => [$group->id],
        ]);
        $syncReq->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->syncUserAccess($syncReq, $target);
        $this->assertCount(1, $target->roles()->get());
        $this->assertCount(1, $target->groups()->get());

        $controller->destroyRole($role);
        $controller->destroyGroup($group);
        $this->assertSame(0, Role::query()->count());
        $this->assertSame(0, Group::query()->count());
    }

    public function test_sso_client_controller_toggle_revoke_and_regenerate_secret(): void
    {
        $controller = app(SsoClientController::class);
        $client = OAuthClient::create([
            'name' => 'Revoke App',
            'redirect_uris' => ['http://revoke.test/callback'],
            'grant_types' => ['authorization_code'],
            'secret' => 'initial-secret',
            'encrypted_secret' => 'initial-secret',
            'revoked' => false,
        ]);

        $user = User::factory()->create();
        Token::query()->forceCreate([
            'id' => 'tok-1',
            'user_id' => $user->id,
            'client_id' => (string) $client->getKey(),
            'scopes' => [],
            'revoked' => false,
            'expires_at' => now()->addHour(),
        ]);

        $controller->toggleRevoke($client);
        $this->assertTrue((bool) $client->fresh()->revoked);
        $this->assertTrue((bool) Token::query()->find('tok-1')->revoked);

        $controller->toggleRevoke($client->fresh());
        $this->assertFalse((bool) $client->fresh()->revoked);

        $req = Request::create('/sso/clients/'.$client->getKey().'/regenerate-secret', 'POST');
        $controller->regenerateSecret($req, $client);
        $this->assertNotSame('initial-secret', $client->fresh()->encrypted_secret);
    }

    public function test_sso_popular_apps_controller_export_returns_json_and_csv(): void
    {
        $controller = new SsoPopularAppsController;
        $client = OAuthClient::create([
            'name' => 'Sikadu',
            'origin_url' => 'https://sikadu.test',
            'redirect_uris' => ['https://sikadu.test/cb'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);

        SsoLoginLog::factory()->create([
            'oauth_client_id' => (string) $client->getKey(),
            'application_name' => 'Sikadu',
            'status' => 'SUCCESS',
            'created_at' => now(),
        ]);

        $jsonResp = $controller->export(Request::create('/sso/popular-apps/export', 'GET', ['format' => 'json']));
        $this->assertSame(200, $jsonResp->getStatusCode());
        $this->assertStringContainsString('popular-apps-', (string) $jsonResp->headers->get('Content-Disposition'));

        $csvResp = $controller->export(Request::create('/sso/popular-apps/export', 'GET', ['format' => 'csv']));
        $this->assertInstanceOf(StreamedResponse::class, $csvResp);

        ob_start();
        $csvResp->sendContent();
        $csvOutput = (string) ob_get_clean();
        $this->assertStringContainsString('Sikadu', $csvOutput);
    }

    public function test_sso_portal_controller_toggle_favorite_attaches_and_detaches(): void
    {
        $controller = new SsoPortalController;
        $user = User::factory()->create();
        $client = OAuthClient::create([
            'name' => 'Fav App',
            'redirect_uris' => ['http://fav.test/cb'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);

        $req = Request::create('/sso/portal/favorites/'.$client->getKey(), 'POST');
        $req->setUserResolver(fn () => $user);

        $controller->toggleFavorite($req, $client);
        $this->assertTrue($user->favoriteApps()->where('oauth_clients.id', (string) $client->getKey())->exists());

        $controller->toggleFavorite($req, $client);
        $this->assertFalse($user->favoriteApps()->where('oauth_clients.id', (string) $client->getKey())->exists());
    }

    public function test_sso_user_management_controller_toggle_lock_and_revoke_tokens(): void
    {
        $controller = new SsoUserManagementController;
        $admin = User::factory()->create(['is_locked' => false]);
        $target = User::factory()->create(['is_locked' => false]);

        $client = OAuthClient::create([
            'name' => 'Target Client',
            'redirect_uris' => ['http://target.test/cb'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);

        Token::query()->forceCreate([
            'id' => 'user-tok-1',
            'user_id' => $target->id,
            'client_id' => (string) $client->getKey(),
            'scopes' => [],
            'revoked' => false,
            'expires_at' => now()->addHour(),
        ]);

        $selfReq = Request::create("/sso/users/{$admin->id}/toggle-lock", 'POST');
        $selfReq->setUserResolver(fn () => $admin);
        $controller->toggleLock($selfReq, $admin);
        $this->assertFalse($admin->fresh()->is_locked);

        $lockReq = Request::create("/sso/users/{$target->id}/toggle-lock", 'POST');
        $lockReq->setUserResolver(fn () => $admin);
        $controller->toggleLock($lockReq, $target);
        $this->assertTrue($target->fresh()->is_locked);
        $this->assertTrue((bool) Token::query()->find('user-tok-1')->revoked);

        $controller->toggleLock($lockReq, $target->fresh());
        $this->assertFalse($target->fresh()->is_locked);

        Token::query()->forceCreate([
            'id' => 'user-tok-2',
            'user_id' => $target->id,
            'client_id' => (string) $client->getKey(),
            'scopes' => [],
            'revoked' => false,
            'expires_at' => now()->addHour(),
        ]);

        $controller->revokeTokens($target);
        $this->assertTrue((bool) Token::query()->find('user-tok-2')->revoked);
    }
}
