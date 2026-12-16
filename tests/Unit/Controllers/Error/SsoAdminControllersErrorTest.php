<?php

namespace Tests\Unit\Controllers\Error;

use App\Http\Controllers\SsoAccessControlController;
use App\Http\Controllers\SsoApiKeyController;
use App\Http\Controllers\SsoClientController;
use App\Http\Controllers\SsoClientRoleController;
use App\Http\Controllers\SsoGroupController;
use App\Http\Requests\Sso\StoreSsoApiKeyRequest;
use App\Http\Requests\Sso\StoreSsoClientRequest;
use App\Http\Requests\Sso\SyncUserAccessRequest;
use App\Http\Requests\Sso\UpdateSsoApiKeyRequest;
use App\Http\Requests\Sso\UpdateSsoClientRequest;
use App\Http\Requests\Sso\UpsertClientRoleRequest;
use App\Http\Requests\Sso\UpsertGroupRequest;
use App\Http\Requests\Sso\UpsertRoleRequest;
use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\Role;
use App\Models\SsoApiKey;
use App\Models\User;
use App\Services\SsoApiKeyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Routing\Route;
use Illuminate\Validation\ValidationException;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Tests\TestCase;

class SsoAdminControllersErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_access_control_controller_handles_duplicate_role_validation_and_empty_sync(): void
    {
        $actor = User::factory()->create();
        $target = User::factory()->create();
        $controller = new SsoAccessControlController;

        $this->assertInstanceOf(InertiaResponse::class, $controller->index());

        $storeRoleReq = UpsertRoleRequest::create('/sso/roles', 'POST', ['name' => 'Auditor', 'slug' => 'auditor']);
        $storeRoleReq->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->storeRole($storeRoleReq);

        $role = Role::query()->firstOrFail();

        $dupReq = UpsertRoleRequest::create('/sso/roles', 'POST', ['name' => 'Auditor']);
        $dupReq->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'));
        try {
            $dupReq->validateResolved();
            $this->fail('Expected ValidationException on duplicate role name.');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('name', $e->errors());
        }

        $updRoleReq = UpsertRoleRequest::create("/sso/roles/{$role->id}", 'PATCH', ['name' => 'Auditor 2', 'slug' => 'auditor']);
        $routeRole = (new Route('PATCH', 'sso/roles/{role}', []))->bind($updRoleReq);
        $routeRole->setParameter('role', $role);
        $updRoleReq->setRouteResolver(fn () => $routeRole)->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->updateRole($updRoleReq, $role);

        $storeGroupReq = UpsertGroupRequest::create('/sso/groups', 'POST', ['name' => 'Temp Group', 'slug' => 'temp-group']);
        $storeGroupReq->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->storeGroup($storeGroupReq);

        $group = Group::query()->firstOrFail();
        $updGroupReq = UpsertGroupRequest::create("/sso/groups/{$group->id}", 'PATCH', ['name' => 'Temp Group 2', 'slug' => 'temp-group']);
        $routeGroup = (new Route('PATCH', 'sso/groups/{group}', []))->bind($updGroupReq);
        $routeGroup->setParameter('group', $group);
        $updGroupReq->setRouteResolver(fn () => $routeGroup)->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->updateGroup($updGroupReq, $group);

        $syncReq = SyncUserAccessRequest::create("/sso/users/{$target->id}/access", 'PUT', [
            'role_ids' => [],
            'group_ids' => [],
        ]);
        $syncReq->setUserResolver(fn () => $actor)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->syncUserAccess($syncReq, $target);

        $controller->destroyRole($role);
        $controller->destroyGroup($group);
        $this->assertSame(0, Role::query()->count());
        $this->assertSame(0, Group::query()->count());
    }

    public function test_api_key_controller_handles_invalid_per_page_bad_ip_validation_and_crud(): void
    {
        $user = User::factory()->create();
        $controller = new SsoApiKeyController(new SsoApiKeyService);

        $this->assertInstanceOf(InertiaResponse::class, $controller->index(Request::create('/sso/api-keys', 'GET', [
            'per_page' => 999,
            'search' => 'none',
        ])));

        $badReq = StoreSsoApiKeyRequest::create('/sso/api-keys', 'POST', [
            'name' => 'Bad IP Key',
            'rate_limit' => 60,
            'allowed_ips' => '999.999.999.999',
            'permissions' => 'GET:/api/v1/users',
        ]);
        $badReq->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'));
        try {
            $badReq->validateResolved();
            $this->fail('Expected ValidationException for bad IP.');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('allowed_ips', $e->errors());
        }

        $storeReq = StoreSsoApiKeyRequest::create('/sso/api-keys', 'POST', [
            'name' => 'Valid Key',
            'rate_limit' => 60,
            'allowed_ips' => '0.0.0.0/0',
            'permissions' => 'get:/api/v1/users',
        ]);
        $storeReq->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->store($storeReq);

        $apiKey = SsoApiKey::query()->firstOrFail();

        $updReq = UpdateSsoApiKeyRequest::create("/sso/api-keys/{$apiKey->id}", 'PATCH', [
            'name' => 'Rotated Key',
            'rate_limit' => 100,
            'allowed_ips' => '127.0.0.1',
            'permissions' => 'POST:/api/v1/users',
            'regenerate_key' => true,
        ]);
        $updReq->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->update($updReq, $apiKey);
        $this->assertSame('Rotated Key', $apiKey->fresh()->name);

        $controller->destroy($apiKey);
        $this->assertSame(0, SsoApiKey::query()->count());
    }

    public function test_client_controller_and_client_role_controller_handle_validation_mismatches_and_crud(): void
    {
        $user = User::factory()->create();
        $clientController = app(SsoClientController::class);
        $roleController = new SsoClientRoleController;

        $this->assertInstanceOf(InertiaResponse::class, $clientController->index(Request::create('/sso/clients', 'GET', [
            'per_page' => 999,
            'search' => 'none',
        ])));

        $storeReq = StoreSsoClientRequest::create('/sso/clients', 'POST', [
            'name' => 'Err Client',
            'redirect_url' => 'https://err-client.test/callback',
            'roles' => [],
        ]);
        $storeReq->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $clientController->store($storeReq);

        /** @var OAuthClient $clientA */
        $clientA = OAuthClient::query()->firstOrFail();
        $clientB = OAuthClient::create([
            'name' => 'Client B',
            'redirect_uris' => ['https://b.test/cb'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);

        $updClientReq = UpdateSsoClientRequest::create("/sso/clients/{$clientA->getKey()}", 'PATCH', [
            'name' => 'Err Client Edited',
            'redirect_url' => 'https://err-client.test/callback2',
        ]);
        $updClientReq->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $clientController->update($updClientReq, $clientA);
        $clientController->toggleRevoke($clientA);
        $clientController->regenerateSecret(Request::create('/', 'POST'), $clientA);

        $this->assertInstanceOf(InertiaResponse::class, $roleController->index(Request::create('/', 'GET', ['per_page' => 500]), $clientA));

        $storeRoleReq = UpsertClientRoleRequest::create('/', 'POST', ['name' => 'Member']);
        $routeStore = (new Route('POST', 'sso/clients/{ssoClient}/roles', []))->bind($storeRoleReq);
        $routeStore->setParameter('ssoClient', $clientA);
        $storeRoleReq->setRouteResolver(fn () => $routeStore)->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $roleController->store($storeRoleReq, $clientA);

        $roleA = $clientA->roles()->firstOrFail();
        $updRoleReq = UpsertClientRoleRequest::create('/', 'PATCH', ['name' => 'Member Edited', 'slug' => 'member']);
        $routeUpd = (new Route('PATCH', 'sso/clients/{ssoClient}/roles/{role}', []))->bind($updRoleReq);
        $routeUpd->setParameter('ssoClient', $clientA);
        $routeUpd->setParameter('role', $roleA);
        $updRoleReq->setRouteResolver(fn () => $routeUpd)->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $roleController->update($updRoleReq, $clientA, $roleA);

        // Role belonging to clientA cannot be destroyed or modified via clientB (404)
        try {
            $roleController->attachUser(Request::create('/', 'POST', ['user_id' => $user->id]), $clientB, $roleA);
            $this->fail('Expected 404 when attaching user to mismatched client role.');
        } catch (NotFoundHttpException) {
            $this->assertFalse($roleA->users()->whereKey($user->id)->exists());
        }

        try {
            $roleController->detachUser($clientB, $roleA, $user);
            $this->fail('Expected 404 when detaching user from mismatched client role.');
        } catch (NotFoundHttpException) {
            $this->assertTrue(true);
        }

        try {
            $roleController->destroy($clientB, $roleA);
            $this->fail('Expected 404 when deleting mismatched client role.');
        } catch (NotFoundHttpException) {
            $this->assertNotNull(Role::query()->find($roleA->id));
        }

        $roleController->destroy($clientA, $roleA);
        $clientController->destroy($clientA);
        $clientController->destroy($clientB);
    }

    public function test_group_controller_handles_empty_search_and_crud(): void
    {
        $user = User::factory()->create();
        $controller = new SsoGroupController;

        $this->assertInstanceOf(InertiaResponse::class, $controller->index(Request::create('/sso/groups', 'GET', [
            'per_page' => 999,
            'search' => 'missing-group',
        ])));

        $storeReq = UpsertGroupRequest::create('/sso/groups/manage', 'POST', [
            'name' => 'Ops Group',
            'slug' => 'ops-group',
        ]);
        $storeReq->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->store($storeReq);

        $group = Group::query()->firstOrFail();
        $updReq = UpsertGroupRequest::create("/sso/groups/manage/{$group->id}", 'PATCH', [
            'name' => 'Ops Group V2',
            'slug' => 'ops-group',
        ]);
        $route = (new Route('PATCH', 'sso/groups/manage/{group}', []))->bind($updReq);
        $route->setParameter('group', $group);
        $updReq->setRouteResolver(fn () => $route)->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->update($updReq, $group);

        $controller->destroy($group);
        $this->assertSame(0, Group::query()->count());
    }
}
