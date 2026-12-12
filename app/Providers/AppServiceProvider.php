<?php

namespace App\Providers;

use App\Models\OAuthClient;
use App\Services\DashboardService;
use App\Services\GatewayService;
use App\Services\ItemShortService;
use App\Services\MasterUrlService;
use App\Services\Oidc\IdTokenResponse;
use App\Services\SandboxService;
use App\Services\SchemaPayloadService;
use App\Services\UrlAccessLogger;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Laravel\Passport\Client;
use Laravel\Passport\Passport;
use Laravel\Passport\Scope;
use Symfony\Component\HttpFoundation\Response;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(DashboardService::class);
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
        $this->configurePassport();
    }

    /**
     * Configure Laravel Passport for SSO / OAuth2 provider support.
     */
    protected function configurePassport(): void
    {
        Passport::useClientModel(OAuthClient::class);
        Passport::useAuthorizationServerResponseType(new IdTokenResponse);

        Passport::tokensCan([
            'openid' => 'Verify your identity',
            'offline_access' => 'Stay signed in',
            'roles' => 'Read your assigned roles',
            'groups' => 'Read your assigned groups',
            'profile' => 'Read your basic profile information',
            'email' => 'Read your email address',
        ]);

        Passport::tokensExpireIn(now()->addDays(15));
        Passport::refreshTokensExpireIn(now()->addDays(30));

        Passport::authorizationView(function (array $parameters): Response {
            /** @var Request $request */
            $request = $parameters['request'];

            /** @var Client $client */
            $client = $parameters['client'];

            /** @var array<int, Scope> $scopes */
            $scopes = $parameters['scopes'];

            /** @var string $authToken */
            $authToken = $parameters['authToken'];

            return Inertia::render('auth/oauth-authorize', [
                'client' => [
                    'id' => (string) $client->getKey(),
                    'name' => $client->name,
                ],
                'scopes' => collect($scopes)->map(fn (Scope $scope): array => [
                    'id' => $scope->id,
                    'description' => $scope->description,
                ])->values()->all(),
                'request' => [
                    'state' => $request->string('state')->toString(),
                ],
                'authToken' => $authToken,
                'csrfToken' => csrf_token(),
            ])->toResponse($request);
        });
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
