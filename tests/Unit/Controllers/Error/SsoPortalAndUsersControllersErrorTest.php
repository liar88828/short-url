<?php

namespace Tests\Unit\Controllers\Error;

use App\Http\Controllers\SsoPopularAppsController;
use App\Http\Controllers\SsoPortalController;
use App\Http\Controllers\SsoUserDetailController;
use App\Http\Controllers\SsoUserManagementController;
use App\Http\Requests\Sso\StoreSsoUserRequest;
use App\Http\Requests\Sso\UpdateSsoUserRequest;
use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\SsoUserRegistration;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Routing\Route;
use Illuminate\Validation\ValidationException;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Tests\TestCase;

class SsoPortalAndUsersControllersErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_popular_apps_and_portal_controllers_handle_empty_and_swapped_dates(): void
    {
        $popular = new SsoPopularAppsController;

        // Swapped from > to dates should normalize cleanly even with 0 apps
        $indexResp = $popular->index(Request::create('/sso/popular-apps', 'GET', [
            'from' => '2026-12-20',
            'to' => '2026-12-01',
            'search' => 'non-existent',
        ]));
        $this->assertInstanceOf(InertiaResponse::class, $indexResp);

        $exportResp = $popular->export(Request::create('/sso/popular-apps/export', 'GET', [
            'format' => 'json',
        ]));
        $this->assertSame(200, $exportResp->getStatusCode());
        $this->assertSame([], $exportResp->getData(true)['apps']);

        $user = User::factory()->create();
        $client = OAuthClient::create([
            'name' => 'Restricted Portal App',
            'redirect_uris' => ['https://restricted.test/cb'],
            'grant_types' => ['authorization_code'],
            'require_registration' => true,
            'revoked' => false,
        ]);

        $portal = new SsoPortalController;
        $portalReq = Request::create('/sso/portal', 'GET', ['search' => 'missing']);
        $portalReq->setUserResolver(fn () => $user);
        $this->assertInstanceOf(InertiaResponse::class, $portal->index($portalReq));

        $favReq = Request::create('/sso/portal/favorites/'.$client->getKey(), 'POST');
        $favReq->setUserResolver(fn () => $user);
        $portal->toggleFavorite($favReq, $client);
        $this->assertTrue($user->favoriteApps()->exists());
    }

    public function test_user_detail_controller_guards_mismatched_registration_and_missing_sessions(): void
    {
        $controller = new SsoUserDetailController;
        $userA = User::factory()->create();
        $userB = User::factory()->create();
        $client = OAuthClient::create([
            'name' => 'User Detail Client',
            'redirect_uris' => ['https://ud.test/cb'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);
        $group = Group::factory()->create();

        $this->assertInstanceOf(InertiaResponse::class, $controller->show(Request::create('/', 'GET', ['per_page' => 999]), $userA));
        $controller->toggleRequirePasswordChange($userA);
        $this->assertTrue($userA->fresh()->require_password_change);

        $controller->destroySession($userA, 'token:missing-token');
        $controller->destroyAllSessions($userA);

        $controller->storeRegistration(Request::create('/', 'POST', [
            'oauth_client_id' => (string) $client->getKey(),
            'role_ids' => [],
        ]), $userA);

        $reg = SsoUserRegistration::query()->firstOrFail();

        // Attempting to update or destroy userA's registration via userB must 404
        try {
            $controller->updateRegistration(Request::create('/', 'PATCH', ['role_ids' => []]), $userB, $reg);
            $this->fail('Expected 404 for mismatched registration owner on update.');
        } catch (NotFoundHttpException) {
            $this->assertTrue(true);
        }

        try {
            $controller->destroyRegistration($userB, $reg);
            $this->fail('Expected 404 for mismatched registration owner on destroy.');
        } catch (NotFoundHttpException) {
            $this->assertNotNull(SsoUserRegistration::query()->find($reg->id));
        }

        $controller->updateRegistration(Request::create('/', 'PATCH', ['role_ids' => []]), $userA, $reg);
        $controller->destroyRegistration($userA, $reg);

        $controller->storeGroupMembership(Request::create('/', 'POST', ['group_id' => $group->id]), $userA);
        $controller->destroyGroupMembership($userA, $group);
        $this->assertFalse($userA->groups()->exists());
    }

    public function test_user_management_controller_prevents_self_lock_self_delete_and_handles_crud(): void
    {
        $controller = new SsoUserManagementController;
        $admin = User::factory()->create(['is_locked' => false]);

        $this->assertInstanceOf(InertiaResponse::class, $controller->index(Request::create('/sso/users', 'GET', [
            'per_page' => 999,
            'search' => 'nobody',
        ])));

        $dupReq = StoreSsoUserRequest::create('/sso/users', 'POST', [
            'email' => $admin->email,
            'first_name' => 'Dup',
        ]);
        $dupReq->setUserResolver(fn () => $admin)->setContainer(app())->setRedirector(app('redirect'));
        try {
            $dupReq->validateResolved();
            $this->fail('Expected ValidationException on duplicate email.');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('email', $e->errors());
        }

        $storeReq = StoreSsoUserRequest::create('/sso/users', 'POST', [
            'email' => 'managed@example.com',
            'first_name' => 'Managed',
            'last_name' => 'User',
        ]);
        $storeReq->setUserResolver(fn () => $admin)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->store($storeReq);

        $managed = User::query()->where('email', 'managed@example.com')->firstOrFail();

        $updReq = UpdateSsoUserRequest::create("/sso/users/{$managed->id}", 'PATCH', [
            'email' => 'managed@example.com',
            'first_name' => 'Managed Edited',
        ]);
        $route = (new Route('PATCH', 'sso/users/{user}', []))->bind($updReq);
        $route->setParameter('user', $managed);
        $updReq->setRouteResolver(fn () => $route)->setUserResolver(fn () => $admin)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->update($updReq, $managed);

        // Self-lock and self-delete must be blocked cleanly
        $selfReq = Request::create('/', 'POST');
        $selfReq->setLaravelSession(app('session.store'));
        $selfReq->setUserResolver(fn () => $admin);
        $controller->toggleLock($selfReq, $admin);
        $this->assertFalse($admin->fresh()->is_locked);

        $controller->impersonate($selfReq, $admin);
        $this->assertSame('You are already signed in as this user.', session('error'));

        $lockedTarget = User::factory()->create(['is_locked' => true]);
        $controller->impersonate($selfReq, $lockedTarget);
        $this->assertSame('Cannot sign in as a locked user.', session('error'));

        $controller->stopImpersonating($selfReq);

        $controller->destroy($selfReq, $admin);
        $this->assertNotNull(User::query()->find($admin->id));

        $controller->revokeTokens($managed);
        $controller->destroy($selfReq, $managed);
        $this->assertNull(User::query()->find($managed->id));
    }
}
