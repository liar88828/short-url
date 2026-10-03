<?php

use App\Http\Controllers\GatewayController;
use App\Http\Middleware\ValidateUrlToken;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Gateway Routes
|--------------------------------------------------------------------------
|
| These routes act as the API Gateway. Requests from Sistem Magang arrive
| with a Bearer url_token. The ValidateUrlToken middleware resolves the
| short URL and stores it in the request. The GatewayController then
| forwards the request (with api_token) to the Sistem Rahasia.
|
| Pattern: /{shortCode}/{subPath?}
| All HTTP methods are accepted.
|
*/

Route::prefix('api')->group(function () {
    Route::any('/{shortCode}/{subPath}', [GatewayController::class, 'forward'])
        ->middleware(ValidateUrlToken::class)
        ->where('shortCode', '[a-zA-Z0-9_-]+')
        ->where('subPath', '.*')
        ->name('gateway.api.forward.sub');

    Route::any('/{shortCode}', [GatewayController::class, 'forward'])
        ->middleware(ValidateUrlToken::class)
        ->where('shortCode', '[a-zA-Z0-9_-]+')
        ->name('gateway.api.forward');
});

Route::any('/{shortCode}/{subPath}', [GatewayController::class, 'forward'])
    ->middleware(ValidateUrlToken::class)
    ->where('shortCode', '[a-zA-Z0-9_-]+')
    ->where('subPath', '.*')
    ->name('gateway.forward.sub');

Route::any('/{shortCode}', [GatewayController::class, 'forward'])
    ->middleware(ValidateUrlToken::class)
    ->where('shortCode', '[a-zA-Z0-9_-]+')
    ->name('gateway.forward');
