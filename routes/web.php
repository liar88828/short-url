<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FakerDefinitionController;
use App\Http\Controllers\ItemShortController;
use App\Http\Controllers\MasterUrlController;
use App\Http\Controllers\SandboxController;
use App\Http\Controllers\SchemaPayloadController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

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
    Route::patch('schema-payloads/{schemaPayload}/toggle-mock', [SchemaPayloadController::class, 'toggleMock'])->name('schema-payloads.toggle-mock');
    Route::delete('schema-payloads/{schemaPayload}', [SchemaPayloadController::class, 'destroy'])->name('schema-payloads.destroy');

    Route::get('faker-definitions', [FakerDefinitionController::class, 'show'])->name('faker-definitions.show');
    Route::post('faker-definitions', [FakerDefinitionController::class, 'store'])->name('faker-definitions.store');
    Route::post('faker-definitions/generate', [FakerDefinitionController::class, 'generate'])->name('faker-definitions.generate');
    Route::delete('faker-definitions/{fakerDefinition}', [FakerDefinitionController::class, 'destroy'])->name('faker-definitions.destroy');

    Route::get('sandbox', [SandboxController::class, 'index'])->name('sandbox');

    Route::redirect('short-urls', '/master-urls')->name('short-urls.index');
});

require __DIR__.'/settings.php';
require __DIR__.'/gateway.php';
