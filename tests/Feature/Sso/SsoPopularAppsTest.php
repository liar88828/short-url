<?php

namespace Tests\Feature\Sso;

use App\Models\SsoLoginLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Passport\ClientRepository;
use Tests\TestCase;

class SsoPopularAppsTest extends TestCase
{
    use RefreshDatabase;

    public function test_oauth_token_issuance_records_sso_login_log(): void
    {
        $user = User::factory()->create();

        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient(
            name: 'E-Learning2',
            redirectUris: ['http://elearning2.test/auth/callback'],
            confidential: true,
        );
        $client->forceFill([
            'skip_authorization' => true,
            'origin_url' => 'https://elearning2.unwahas.ac.id',
        ])->save();

        $plainSecret = $client->plainSecret;
        $state = Str::random(40);

        $authorizeResponse = $this->actingAs($user)->get('/oauth/authorize?'.http_build_query([
            'client_id' => $client->getKey(),
            'redirect_uri' => 'http://elearning2.test/auth/callback',
            'response_type' => 'code',
            'scope' => 'roles groups',
            'state' => $state,
        ]));

        $location = (string) $authorizeResponse->headers->get('Location');
        parse_str((string) parse_url($location, PHP_URL_QUERY), $query);

        $this->postJson('/oauth/token', [
            'grant_type' => 'authorization_code',
            'client_id' => $client->getKey(),
            'client_secret' => $plainSecret,
            'redirect_uri' => 'http://elearning2.test/auth/callback',
            'code' => $query['code'],
        ])->assertOk();

        $this->assertDatabaseHas('sso_login_logs', [
            'oauth_client_id' => (string) $client->getKey(),
            'user_id' => $user->id,
        ]);
        $this->assertDatabaseCount('sso_login_logs', 1);
    }

    public function test_popular_apps_metrics_filters_and_exports(): void
    {
        $admin = User::factory()->create();
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $clientRepo = app(ClientRepository::class);
        $elearning = $clientRepo->createAuthorizationCodeGrantClient('E-Learning2', ['https://elearning2.test/cb']);
        $elearning->forceFill(['origin_url' => 'https://elearning2.unwahas.ac.id'])->save();

        $sikadu = $clientRepo->createAuthorizationCodeGrantClient('SIKADU', ['https://sikadu.test/cb']);
        $sikadu->forceFill(['origin_url' => 'https://sikadu2.unwahas.ac.id'])->save();

        // 3 recent logins for E-Learning2 (2 unique users)
        SsoLoginLog::factory()->create(['oauth_client_id' => (string) $elearning->getKey(), 'user_id' => $userA->id, 'created_at' => now()->subDay()]);
        SsoLoginLog::factory()->create(['oauth_client_id' => (string) $elearning->getKey(), 'user_id' => $userA->id, 'created_at' => now()->subHours(5)]);
        SsoLoginLog::factory()->create(['oauth_client_id' => (string) $elearning->getKey(), 'user_id' => $userB->id, 'created_at' => now()->subMinutes(10)]);

        // 1 recent login for SIKADU + 1 old login outside 7-day window
        SsoLoginLog::factory()->create(['oauth_client_id' => (string) $sikadu->getKey(), 'user_id' => $userB->id, 'created_at' => now()->subDays(2)]);
        SsoLoginLog::factory()->create(['oauth_client_id' => (string) $sikadu->getKey(), 'user_id' => $userA->id, 'created_at' => now()->subDays(20)]);

        $this->actingAs($admin)
            ->get(route('sso.popular-apps.index', ['days' => 7]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sso/popular-apps/index')
                ->where('summary.total_logins', 4)
                ->where('summary.unique_users', 2)
                ->where('summary.top_app_name', 'E-Learning2')
                ->where('topApps.0.name', 'E-Learning2')
                ->where('topApps.0.opens_count', 3)
                ->where('topApps.0.unique_users_count', 2)
                ->where('topApps.0.share_percentage', 75)
                ->where('topApps.1.name', 'SIKADU')
                ->where('topApps.1.opens_count', 1)
            );

        // Filter by specific application + 30 days
        $this->actingAs($admin)
            ->get(route('sso.popular-apps.index', [
                'days' => 30,
                'app_ids' => [(string) $sikadu->getKey()],
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.total_logins', 2)
                ->where('summary.top_app_name', 'SIKADU')
                ->has('apps', 1)
            );

        // Export CSV & JSON
        $csvResponse = $this->actingAs($admin)->get(route('sso.popular-apps.export', ['days' => 30]));
        $csvResponse->assertOk();
        $this->assertStringContainsString('E-Learning2', $csvResponse->streamedContent());

        $this->actingAs($admin)
            ->getJson(route('sso.popular-apps.export', ['days' => 30, 'format' => 'json']))
            ->assertOk()
            ->assertJsonPath('summary.total_logins', 5);
    }
}
