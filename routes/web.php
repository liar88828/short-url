<?php

use App\Http\Controllers\Api\SsoUserController;
use App\Http\Controllers\Auth\WebLoginChallengeController;
use App\Http\Controllers\Auth\WebQrLoginController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GlobalSettingController;
use App\Http\Controllers\ItemShortController;
use App\Http\Controllers\MasterUrlController;
use App\Http\Controllers\ObservabilityErrorLogsController;
use App\Http\Controllers\ObservabilityLogsController;
use App\Http\Controllers\ObservabilityMetricsController;
use App\Http\Controllers\ObservabilityTracesController;
use App\Http\Controllers\OidcDiscoveryController;
use App\Http\Controllers\OidcJwksController;
use App\Http\Controllers\SandboxController;
use App\Http\Controllers\SchemaPayloadController;
use App\Http\Controllers\SsoAccessControlController;
use App\Http\Controllers\SsoApiKeyController;
use App\Http\Controllers\SsoClientController;
use App\Http\Controllers\SsoClientRoleController;
use App\Http\Controllers\SsoGroupController;
use App\Http\Controllers\SsoLogoutController;
use App\Http\Controllers\SsoPopularAppsController;
use App\Http\Controllers\SsoPortalController;
use App\Http\Controllers\SsoUserDetailController;
use App\Http\Controllers\SsoUserManagementController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');
Route::middleware(['guest', 'throttle:60,1'])->group(function () {
    Route::post('qr-login/session', [WebQrLoginController::class, 'create'])->name('qr-login.session');
    Route::get('qr-login/status/{token}', [WebQrLoginController::class, 'status'])->name('qr-login.status');
    Route::post('login-challenge', [WebLoginChallengeController::class, 'create'])->name('login-challenge.create');
    Route::post('login-challenge/resend', [WebLoginChallengeController::class, 'resend'])->name('login-challenge.resend');
    Route::get('login-challenge/status/{token}', [WebLoginChallengeController::class, 'status'])->name('login-challenge.status');
});
Route::get('.well-known/openid-configuration', OidcDiscoveryController::class)->name('oidc.discovery');
Route::get('.well-known/jwks.json', OidcJwksController::class)->name('oidc.jwks');
Route::get('logout', SsoLogoutController::class)->name('sso.logout');
Route::get('oauth/userinfo', [SsoUserController::class, 'show'])
    ->middleware('auth:api')
    ->name('oauth.userinfo');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::inertia('tutorial', 'tutorial')->name('tutorial');

    Route::resource('master-urls', MasterUrlController::class)->except(['show']);
    Route::resource('item-shorts', ItemShortController::class)->except(['index', 'show']);
    Route::patch('item-shorts/{itemShort}/allowed-endpoints', [ItemShortController::class, 'updateAllowedEndpoints'])->name('item-shorts.allowed-endpoints');
    Route::get('item-shorts/{itemShort}/logs', [ItemShortController::class, 'logs'])->name('item-shorts.logs');
    Route::get('item-shorts/{itemShort}/logs/{urlAccessLog}', [ItemShortController::class, 'showLog'])->name('item-shorts.logs.show');
    Route::delete('item-shorts/{itemShort}/logs/{urlAccessLog}', [ItemShortController::class, 'destroyLog'])->name('item-shorts.logs.destroy');
    Route::get('item-shorts/{itemShort}/schemas', [ItemShortController::class, 'schemas'])->name('item-shorts.schemas');

    Route::get('schemas', [SchemaPayloadController::class, 'index'])->name('schema-payloads.index');
    Route::post('schema-payloads', [SchemaPayloadController::class, 'store'])->name('schema-payloads.store');
    Route::delete('schema-payloads/{schemaPayload}', [SchemaPayloadController::class, 'destroy'])->name('schema-payloads.destroy');

    Route::get('sandbox', [SandboxController::class, 'index'])->name('sandbox');
    Route::get('global-settings', [GlobalSettingController::class, 'index'])->name('global-settings.index');
    Route::patch('global-settings', [GlobalSettingController::class, 'update'])->name('global-settings.update');
    Route::post('global-settings/toggle-login-portal', [GlobalSettingController::class, 'toggleLoginPortal'])->name('global-settings.toggle-login-portal');

    Route::prefix('observability')->name('observability.')->group(function () {
        Route::get('logs', [ObservabilityLogsController::class, 'index'])->name('logs.index');
        Route::post('logs/clear', [ObservabilityLogsController::class, 'clear'])->name('logs.clear');

        Route::get('metrics', [ObservabilityMetricsController::class, 'index'])->name('metrics.index');
        Route::post('metrics/snapshot', [ObservabilityMetricsController::class, 'captureSnapshot'])->name('metrics.snapshot');

        Route::get('traces', [ObservabilityTracesController::class, 'index'])->name('traces.index');
        Route::get('traces/{requestTrace}', [ObservabilityTracesController::class, 'show'])->name('traces.show');
        Route::delete('traces', [ObservabilityTracesController::class, 'clear'])->name('traces.clear');

        Route::get('errors', [ObservabilityErrorLogsController::class, 'index'])->name('errors.index');
        Route::post('errors/ping', [ObservabilityErrorLogsController::class, 'ping'])->name('errors.ping');
        Route::post('errors/test', [ObservabilityErrorLogsController::class, 'testError'])->name('errors.test');
        Route::patch('errors/{errorLog}/resolve', [ObservabilityErrorLogsController::class, 'resolve'])->name('errors.resolve');
        Route::delete('errors/{errorLog}', [ObservabilityErrorLogsController::class, 'destroy'])->name('errors.destroy');

        Route::inertia('portal-debug', 'auth/portal')->name('portal-debug');
    });

    Route::prefix('sso')->name('sso.')->group(function () {
        Route::get('portal', [SsoPortalController::class, 'index'])->name('portal.index');
        Route::post('portal/favorites/{ssoClient}', [SsoPortalController::class, 'toggleFavorite'])->name('portal.toggle-favorite');

        Route::get('users', [SsoUserManagementController::class, 'index'])->name('users.index');
        Route::get('users/{user}', [SsoUserDetailController::class, 'show'])->name('users.show');
        Route::post('users', [SsoUserManagementController::class, 'store'])->name('users.store');
        Route::patch('users/{user}', [SsoUserManagementController::class, 'update'])->name('users.update');
        Route::post('users/{user}/toggle-lock', [SsoUserManagementController::class, 'toggleLock'])->name('users.toggle-lock');
        Route::post('users/{user}/toggle-password-change', [SsoUserDetailController::class, 'toggleRequirePasswordChange'])->name('users.toggle-password-change');
        Route::post('users/{user}/revoke-tokens', [SsoUserManagementController::class, 'revokeTokens'])->name('users.revoke-tokens');
        Route::post('users/{user}/impersonate', [SsoUserManagementController::class, 'impersonate'])->name('users.impersonate');
        Route::post('impersonate/stop', [SsoUserManagementController::class, 'stopImpersonating'])->name('impersonate.stop');
        Route::delete('users/{user}/sessions', [SsoUserDetailController::class, 'destroyAllSessions'])->name('users.sessions.destroy-all');
        Route::delete('users/{user}/sessions/{sessionId}', [SsoUserDetailController::class, 'destroySession'])->name('users.sessions.destroy');
        Route::post('users/{user}/registrations', [SsoUserDetailController::class, 'storeRegistration'])->name('users.registrations.store');
        Route::patch('users/{user}/registrations/{registration}', [SsoUserDetailController::class, 'updateRegistration'])->name('users.registrations.update');
        Route::delete('users/{user}/registrations/{registration}', [SsoUserDetailController::class, 'destroyRegistration'])->name('users.registrations.destroy');
        Route::post('users/{user}/memberships', [SsoUserDetailController::class, 'storeGroupMembership'])->name('users.memberships.store');
        Route::delete('users/{user}/memberships/{group}', [SsoUserDetailController::class, 'destroyGroupMembership'])->name('users.memberships.destroy');
        Route::delete('users/{user}', [SsoUserManagementController::class, 'destroy'])->name('users.destroy');

        Route::get('clients', [SsoClientController::class, 'index'])->name('clients.index');
        Route::post('clients', [SsoClientController::class, 'store'])->name('clients.store');
        Route::patch('clients/{ssoClient}', [SsoClientController::class, 'update'])->name('clients.update');
        Route::post('clients/{ssoClient}/toggle-revoke', [SsoClientController::class, 'toggleRevoke'])->name('clients.toggle-revoke');
        Route::post('clients/{ssoClient}/regenerate-secret', [SsoClientController::class, 'regenerateSecret'])->name('clients.regenerate-secret');
        Route::delete('clients/{ssoClient}', [SsoClientController::class, 'destroy'])->name('clients.destroy');

        Route::get('clients/{ssoClient}/roles', [SsoClientRoleController::class, 'index'])->name('clients.roles.index');
        Route::post('clients/{ssoClient}/roles', [SsoClientRoleController::class, 'store'])->name('clients.roles.store');
        Route::patch('clients/{ssoClient}/roles/{role}', [SsoClientRoleController::class, 'update'])->name('clients.roles.update');
        Route::delete('clients/{ssoClient}/roles/{role}', [SsoClientRoleController::class, 'destroy'])->name('clients.roles.destroy');
        Route::post('clients/{ssoClient}/roles/{role}/users', [SsoClientRoleController::class, 'attachUser'])->name('clients.roles.users.store');
        Route::delete('clients/{ssoClient}/roles/{role}/users/{user}', [SsoClientRoleController::class, 'detachUser'])->name('clients.roles.users.destroy');

        Route::get('groups', [SsoGroupController::class, 'index'])->name('groups.index');
        Route::post('groups/manage', [SsoGroupController::class, 'store'])->name('groups.manage.store');
        Route::patch('groups/manage/{group}', [SsoGroupController::class, 'update'])->name('groups.manage.update');
        Route::delete('groups/manage/{group}', [SsoGroupController::class, 'destroy'])->name('groups.manage.destroy');

        Route::get('api-keys', [SsoApiKeyController::class, 'index'])->name('api-keys.index');
        Route::post('api-keys', [SsoApiKeyController::class, 'store'])->name('api-keys.store');
        Route::patch('api-keys/{ssoApiKey}', [SsoApiKeyController::class, 'update'])->name('api-keys.update');
        Route::delete('api-keys/{ssoApiKey}', [SsoApiKeyController::class, 'destroy'])->name('api-keys.destroy');

        Route::get('popular-apps', [SsoPopularAppsController::class, 'index'])->name('popular-apps.index');
        Route::get('popular-apps/export', [SsoPopularAppsController::class, 'export'])->name('popular-apps.export');

        Route::get('access-control', [SsoAccessControlController::class, 'index'])->name('access-control.index');
        Route::post('roles', [SsoAccessControlController::class, 'storeRole'])->name('roles.store');
        Route::patch('roles/{role}', [SsoAccessControlController::class, 'updateRole'])->name('roles.update');
        Route::delete('roles/{role}', [SsoAccessControlController::class, 'destroyRole'])->name('roles.destroy');
        Route::post('groups', [SsoAccessControlController::class, 'storeGroup'])->name('groups.store');
        Route::patch('groups/{group}', [SsoAccessControlController::class, 'updateGroup'])->name('groups.update');
        Route::delete('groups/{group}', [SsoAccessControlController::class, 'destroyGroup'])->name('groups.destroy');
        Route::put('users/{user}/access', [SsoAccessControlController::class, 'syncUserAccess'])->name('users.access.sync');
    });

    Route::redirect('short-urls', '/master-urls')->name('short-urls.index');
});

require __DIR__.'/settings.php';
require __DIR__.'/gateway.php';
