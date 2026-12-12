<?php

namespace Tests\Feature;

use App\Models\GlobalSetting;
use App\Models\RequestTrace;
use App\Models\SystemMetricSnapshot;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ObservabilityTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_from_observability_pages(): void
    {
        $this->get('/observability/logs')->assertRedirect('/login');
        $this->get('/observability/metrics')->assertRedirect('/login');
        $this->get('/observability/traces')->assertRedirect('/login');
    }

    public function test_logs_page_parses_monolog_entries_with_levels_and_stack_traces(): void
    {
        $user = User::factory()->create();
        $tempLogName = 'test-observability.log';
        $tempLogPath = storage_path('logs/'.$tempLogName);

        File::ensureDirectoryExists(storage_path('logs'));
        File::put($tempLogPath, implode("\n", [
            '[2026-12-12 10:00:00] local.INFO: Sample info log {"user_id":1}',
            '[2026-12-12 10:01:00] local.ERROR: Sample error occurred {"code":500}',
            '[stacktrace]',
            '#0 /app/Test.php(10): run()',
        ]));

        try {
            $response = $this->actingAs($user)
                ->get('/observability/logs?tab=system&file='.$tempLogName.'&level=error');

            $response->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('observability/logs/index')
                    ->where('selectedFile', $tempLogName)
                    ->where('systemLogs.summary.total', 2)
                    ->where('systemLogs.summary.error', 1)
                    ->where('systemLogs.summary.info', 1)
                    ->has('systemLogs.entries', 1)
                    ->where('systemLogs.entries.0.level', 'error')
                    ->where('systemLogs.entries.0.has_stack_trace', true)
                );

            $this->actingAs($user)
                ->post('/observability/logs/clear', ['file' => $tempLogName])
                ->assertRedirect();

            $this->assertSame('', File::get($tempLogPath));
        } finally {
            File::delete($tempLogPath);
        }
    }

    public function test_metrics_page_renders_telemetry_and_captures_snapshot(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get('/observability/metrics?range=1h')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('observability/metrics/index')
                ->where('range', '1h')
                ->has('system.php_version')
                ->has('summary.avg_latency_ms')
                ->has('summary.p95_latency_ms')
                ->has('series', 12)
            );

        $this->actingAs($user)
            ->post('/observability/metrics/snapshot')
            ->assertRedirect();

        $this->assertGreaterThanOrEqual(1, SystemMetricSnapshot::query()->count());
    }

    public function test_requests_capture_distributed_traces_and_spans_and_can_be_inspected(): void
    {
        $user = User::factory()->create();

        $dashboardResponse = $this->actingAs($user)->get('/dashboard');
        $dashboardResponse->assertOk();

        $traceIdHeader = $dashboardResponse->headers->get('X-Trace-Id');
        $this->assertNotEmpty($traceIdHeader);

        /** @var RequestTrace|null $trace */
        $trace = RequestTrace::query()->where('trace_id', $traceIdHeader)->first();
        $this->assertNotNull($trace);
        $this->assertSame('/dashboard', $trace->path);
        $this->assertGreaterThanOrEqual(2, $trace->spans()->count());

        $this->actingAs($user)
            ->get('/observability/traces')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('observability/traces/index')
                ->has('traces.data')
                ->has('summary.total_traces')
            );

        $this->actingAs($user)
            ->getJson('/observability/traces/'.$trace->id)
            ->assertOk()
            ->assertJsonPath('trace.trace_id', $traceIdHeader)
            ->assertJsonStructure([
                'trace' => ['id', 'trace_id', 'spans'],
                'bottleneck',
                'componentBreakdown',
            ]);

        $this->actingAs($user)
            ->delete('/observability/traces')
            ->assertRedirect();

        $this->assertSame(0, RequestTrace::query()->count());
    }

    public function test_global_settings_can_configure_and_disable_observability_tracing(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patch('/global-settings', [
                'is_log_enabled' => true,
                'is_cache_enabled' => true,
                'cache_ttl_seconds' => 600,
                'is_observability_traces_enabled' => false,
                'observability_trace_retention_limit' => 500,
                'observability_slow_query_ms' => 50,
                'is_observability_metrics_snapshot_enabled' => false,
                'observability_metrics_snapshot_interval_seconds' => 120,
            ])
            ->assertRedirect();

        $settings = GlobalSetting::current();
        $this->assertFalse($settings->is_observability_traces_enabled);
        $this->assertSame(500, $settings->observability_trace_retention_limit);
        $this->assertSame(50, $settings->observability_slow_query_ms);
        $this->assertFalse($settings->is_observability_metrics_snapshot_enabled);
        $this->assertSame(120, $settings->observability_metrics_snapshot_interval_seconds);

        RequestTrace::query()->delete();

        $response = $this->actingAs($user)->get('/dashboard');
        $response->assertOk();
        $this->assertNull($response->headers->get('X-Trace-Id'));
        $this->assertSame(0, RequestTrace::query()->count());
    }
}
