<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Unwahas\ErrorRedirect\Models\ErrorLog;
use Unwahas\ErrorRedirect\Support\LogRedirect;

class ErrorRedirectIntegrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config()->set('error-redirect.api.key', 'test-error-redirect-key');
        config()->set('error-redirect.firebase.enabled', false);
    }

    public function test_error_logs_api_requires_valid_api_key(): void
    {
        $this->getJson('/api/error-logs/ping')
            ->assertUnauthorized();

        $this->getJson('/api/error-logs/ping', [
            'X-Error-Log-Key' => 'wrong-key',
        ])->assertUnauthorized();

        $this->getJson('/api/error-logs/ping', [
            'X-Error-Log-Key' => 'test-error-redirect-key',
        ])->assertOk();
    }

    public function test_log_redirect_records_and_exposes_logs_via_api(): void
    {
        LogRedirect::error('Gateway integration test error', ['source' => 'phpunit']);

        $this->assertDatabaseHas('error_logs', [
            'message' => 'Gateway integration test error',
        ]);

        $this->getJson('/api/error-logs', [
            'X-Error-Log-Key' => 'test-error-redirect-key',
        ])->assertOk()
            ->assertJsonFragment([
                'message' => 'Gateway integration test error',
            ]);
    }

    public function test_authenticated_user_can_ping_and_send_example_error_from_observability_ui(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('observability.errors.index'))
            ->assertOk();

        $this->actingAs($user)
            ->postJson(route('observability.errors.ping'))
            ->assertOk()
            ->assertJson([
                'ok' => true,
                'status_code' => 200,
            ]);

        $this->actingAs($user)
            ->post(route('observability.errors.test'), [
                'level' => 'error',
                'message' => 'UI sample error message',
                'mode' => 'message',
            ])
            ->assertRedirect();

        $log = ErrorLog::query()->where('message', 'UI sample error message')->firstOrFail();

        $this->actingAs($user)
            ->patch(route('observability.errors.resolve', $log))
            ->assertRedirect();

        $this->assertNotNull($log->fresh()?->resolved_at);

        $this->actingAs($user)
            ->delete(route('observability.errors.destroy', $log))
            ->assertRedirect();

        $this->assertDatabaseMissing('error_logs', ['id' => $log->id]);
    }
}
