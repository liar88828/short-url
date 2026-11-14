<?php

namespace Tests\Feature;

use App\Models\GlobalSetting;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\User;
use App\Services\GatewayService;
use App\Services\UrlAccessLogger;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class GlobalSettingTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_from_global_settings(): void
    {
        $this->get('/global-settings')->assertRedirect('/login');
        $this->patch('/global-settings', [
            'is_log_enabled' => false,
            'is_cache_enabled' => false,
        ])->assertRedirect('/login');
    }

    public function test_authenticated_users_can_view_global_settings_with_defaults(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get('/global-settings')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('global-settings/index')
                ->where('settings.is_log_enabled', true)
                ->where('settings.is_cache_enabled', true)
                ->where('settings.cache_ttl_seconds', 600)
            );
    }

    public function test_authenticated_users_can_update_global_settings(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patch('/global-settings', [
                'is_log_enabled' => false,
                'is_cache_enabled' => false,
                'cache_ttl_seconds' => 120,
            ])
            ->assertRedirect();

        $settings = GlobalSetting::current();
        $this->assertFalse($settings->is_log_enabled);
        $this->assertFalse($settings->is_cache_enabled);
        $this->assertSame(120, $settings->cache_ttl_seconds);
    }

    public function test_update_requires_boolean_fields(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patch('/global-settings', [
                'is_log_enabled' => 'invalid',
                'is_cache_enabled' => 'invalid',
                'cache_ttl_seconds' => 0,
            ])
            ->assertSessionHasErrors(['is_log_enabled', 'is_cache_enabled', 'cache_ttl_seconds']);
    }

    public function test_url_access_logger_skips_logging_when_global_log_is_disabled(): void
    {
        GlobalSetting::query()->create([
            'is_log_enabled' => false,
            'is_cache_enabled' => true,
        ]);

        $master = MasterUrl::factory()->create();
        $item = ItemShort::factory()->create(['master_url_id' => $master->id]);
        $logger = app(UrlAccessLogger::class);

        $request = Request::create('/api/'.$item->short_url.'/users', 'GET');
        $logger->logSuccess($request, $item, 'https://example.com/users', 200, 0, '{"ok":true}');
        $logger->logAuthFailure($request, 'invalid_token', 401);

        $this->assertDatabaseCount('url_access_logs', 0);
    }

    public function test_gateway_service_bypasses_cache_when_global_cache_is_disabled(): void
    {
        GlobalSetting::query()->create([
            'is_log_enabled' => true,
            'is_cache_enabled' => false,
        ]);

        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.upstream.com',
            'original_token' => 'upstream-token',
        ]);
        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url' => 'proxy-global-cache',
        ]);
        SchemaPayload::factory()->create([
            'item_short_id' => $item->id,
            'sub_path' => 'users',
            'http_method' => 'GET',
            'is_cache' => true,
        ]);

        Http::fake([
            'api.upstream.com/*' => Http::sequence()
                ->push(['call' => 1], 200)
                ->push(['call' => 2], 200),
        ]);

        Cache::flush();
        GlobalSetting::query()->first()->update(['is_cache_enabled' => false]);

        $service = app(GatewayService::class);

        $request = Request::create('/proxy-global-cache/users', 'GET');
        $request->attributes->set('master_url', $master);
        $request->attributes->set('item_short', $item);

        $first = $service->forward($request, 'proxy-global-cache', 'users');
        $second = $service->forward($request, 'proxy-global-cache', 'users');

        $this->assertStringContainsString('"call":1', (string) $first->getContent());
        $this->assertStringContainsString('"call":2', (string) $second->getContent());
        $this->assertNull($first->headers->get('X-Gateway-Cache'));
    }

    public function test_current_works_with_serialized_database_cache_and_recovers_from_corrupt_cache(): void
    {
        config(['cache.default' => 'database', 'cache.serializable_classes' => false]);
        Cache::clearResolvedInstances();

        // Seed a corrupt/legacy non-array cache entry (simulating __PHP_Incomplete_Class)
        Cache::forever(GlobalSetting::CACHE_KEY, new \stdClass);

        $setting = GlobalSetting::current();

        $this->assertInstanceOf(GlobalSetting::class, $setting);
        $this->assertTrue($setting->is_log_enabled);
        $this->assertTrue($setting->is_cache_enabled);

        // Subsequent read from database cache store still returns a real GlobalSetting instance
        $cachedSetting = GlobalSetting::current();
        $this->assertInstanceOf(GlobalSetting::class, $cachedSetting);
        $this->assertSame($setting->id, $cachedSetting->id);

        // Updating via the cached hydrated model persists and invalidates cache
        $cachedSetting->update(['is_log_enabled' => false]);
        $this->assertFalse(GlobalSetting::current()->is_log_enabled);
    }
}
