<?php

namespace App\Providers;

use App\Services\DashboardService;
use App\Services\DynamicMockGeneratorService;
use App\Services\FakerDefinitionService;
use App\Services\GatewayService;
use App\Services\ItemShortService;
use App\Services\MasterUrlService;
use App\Services\SandboxService;
use App\Services\SchemaPayloadService;
use App\Services\UrlAccessLogger;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(DashboardService::class);
        $this->app->singleton(DynamicMockGeneratorService::class);
        $this->app->singleton(FakerDefinitionService::class);
        $this->app->singleton(GatewayService::class);
        $this->app->singleton(ItemShortService::class);
        $this->app->singleton(MasterUrlService::class);
        $this->app->singleton(SandboxService::class);
        $this->app->singleton(SchemaPayloadService::class);
        $this->app->singleton(UrlAccessLogger::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
