<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\FirebaseAuthController;
use App\Http\Controllers\Api\LoginChallengeController;
use App\Http\Controllers\Api\QrLoginController;
use App\Http\Controllers\Api\SsoUserController;
use App\Http\Controllers\Api\V1\SsoProviderApiController;
use App\Http\Middleware\BlockApiV1OnErrors;
use App\Http\Middleware\CacheApiV1Response;
use App\Http\Middleware\LogApiV1Request;
use App\Http\Middleware\RecordApiV1ResponseSchema;
use App\Http\Middleware\VerifyFirebaseAuth;
use App\Http\Middleware\VerifySsoApiKey;
use Illuminate\Support\Facades\Route;

Route::get('/ping', fn () => response()->json(['ok' => true]))->name('api.ping');

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:10,1')
    ->name('api.login');

Route::middleware(['auth:api', 'throttle:60,1'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('api.logout');
    Route::get('/user', [SsoUserController::class, 'show'])->name('api.user');
    Route::get('/userinfo', [SsoUserController::class, 'show'])->name('api.userinfo');
    Route::post('/device/fcm-token', [LoginChallengeController::class, 'storeFcmToken'])->name('api.device.fcm-token');
    Route::get('/login-challenge/pending', [LoginChallengeController::class, 'pending'])->name('api.login-challenge.pending');
    Route::post('/login-challenge/respond', [LoginChallengeController::class, 'respond'])->name('api.login-challenge.respond');
    Route::post('/qr-login/scan', [QrLoginController::class, 'scan'])->name('api.qr-login.scan');
    Route::post('/qr-login/approve', [QrLoginController::class, 'approve'])->name('api.qr-login.approve');
});

Route::middleware([VerifyFirebaseAuth::class, 'throttle:60,1'])->group(function () {
    Route::post('/firebase/link', [FirebaseAuthController::class, 'link'])->name('api.firebase.link');
});

Route::prefix('v1')
    ->middleware([
        BlockApiV1OnErrors::class,
        CacheApiV1Response::class,
        RecordApiV1ResponseSchema::class,
        LogApiV1Request::class,
    ])
    ->name('api.v1.')->group(function () {
        Route::post('/verify', [SsoProviderApiController::class, 'verify'])->name('verify');

        Route::middleware(VerifySsoApiKey::class)->group(function () {
            Route::get('/api-keys', [SsoProviderApiController::class, 'listApiKeys'])->name('api-keys.index');
            Route::post('/api-keys', [SsoProviderApiController::class, 'storeApiKey'])->name('api-keys.store');
            Route::get('/api-keys/{apiKeyId}', [SsoProviderApiController::class, 'showApiKey'])->name('api-keys.show');
            Route::put('/api-keys/{apiKeyId}', [SsoProviderApiController::class, 'updateApiKey'])->name('api-keys.update');
            Route::delete('/api-keys/{apiKeyId}', [SsoProviderApiController::class, 'destroyApiKey'])->name('api-keys.destroy');

            Route::get('/users', [SsoProviderApiController::class, 'listUsers'])->name('users.index');
            Route::get('/users/{user}', [SsoProviderApiController::class, 'showUser'])->name('users.show');
            Route::get('/applications', [SsoProviderApiController::class, 'listApplications'])->name('applications.index');
            Route::get('/groups', [SsoProviderApiController::class, 'listGroups'])->name('groups.index');
        });
    });
