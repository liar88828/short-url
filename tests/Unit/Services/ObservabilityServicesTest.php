<?php

namespace Tests\Unit\Services;

use App\Models\OAuthClient;
use App\Models\RequestTrace;
use App\Models\SsoLoginLog;
use App\Models\TraceSpan;
use App\Models\UrlAccessLog;
use App\Models\User;
use App\Services\ObservabilityLogsService;
use App\Services\ObservabilityMetricsService;
use App\Services\ObservabilityTracesService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class ObservabilityServicesTest extends TestCase
{
    use RefreshDatabase;

    public function test_logs_service_lists_resolves_parses_filters_and_clears_files(): void
    {
        $service = new ObservabilityLogsService;
        $tempName = 'unit-obs-service.log';
        $tempPath = storage_path('logs/'.$tempName);

        File::ensureDirectoryExists(storage_path('logs'));
        File::put($tempPath, implode("\n", [
            '[2026-12-12 08:00:00] local.INFO: First message {"ok":true}',
            '[2026-12-12 08:01:00] local.WARNING: Careful now',
            '[2026-12-12 08:02:00] local.ERROR: Failure happened {"code":500}',
            '[stacktrace]',
            '#0 app/Service.php(12): fail()',
        ]));

        try {
            $files = $service->listLogFiles();
            $this->assertTrue(collect($files)->contains('name', $tempName));

            $this->assertSame(realpath($tempPath), realpath((string) $service->resolveSafeLogPath('../'.$tempName)));
            $this->assertNull($service->resolveSafeLogPath('not-a-log.txt'));
            $this->assertNull($service->resolveSafeLogPath('missing-file.log'));

            $all = $service->getSystemLogs($tempName);
            $this->assertSame(3, $all['summary']['total']);
            $this->assertSame(1, $all['summary']['error']);
            $this->assertSame(1, $all['summary']['warning']);
            $this->assertSame(1, $all['summary']['info']);

            $filtered = $service->getSystemLogs($tempName, 'error', 'Failure');
            $this->assertSame(1, $filtered['meta']['total']);
            $this->assertTrue($filtered['entries'][0]['has_stack_trace']);

            $this->assertTrue($service->clearLogFile($tempName));
            $this->assertSame('', File::get($tempPath));
            $this->assertFalse($service->clearLogFile('missing.log'));
        } finally {
            File::delete($tempPath);
        }
    }

    public function test_logs_service_fetches_gateway_and_sso_logs(): void
    {
        $service = new ObservabilityLogsService;
        $user = User::factory()->create();
        $client = OAuthClient::create([
            'name' => 'Test Client',
            'redirect_uris' => ['http://client.test/callback'],
            'grant_types' => ['authorization_code'],
            'revoked' => false,
        ]);

        UrlAccessLog::factory()->create([
            'short_url' => 'demo-url',
            'request_path' => 'api/demo-url/items',
            'response_status' => 500,
            'accessed_at' => now(),
        ]);

        SsoLoginLog::factory()->create([
            'oauth_client_id' => (string) $client->getKey(),
            'application_name' => 'Test Client',
            'user_id' => $user->id,
            'status' => 'SUCCESS',
        ]);

        $gateway = $service->getGatewayLogs('demo-url', 'error');
        $this->assertSame(1, $gateway->total());

        $sso = $service->getSsoLogs('Test Client', 'success');
        $this->assertSame(1, $sso->total());
    }

    public function test_metrics_service_collects_system_metrics_snapshots_and_aggregates(): void
    {
        $service = new ObservabilityMetricsService;

        RequestTrace::query()->create([
            'trace_id' => 'trace-fast',
            'method' => 'GET',
            'path' => '/api/v1/users',
            'service_name' => 'api-v1',
            'status_code' => 200,
            'duration_ms' => 40,
            'memory_peak_kb' => 2048,
            'sql_count' => 2,
            'sql_duration_ms' => 5.5,
            'http_client_count' => 0,
            'is_error' => false,
            'started_at' => now()->subMinutes(5),
        ]);

        RequestTrace::query()->create([
            'trace_id' => 'trace-err',
            'method' => 'POST',
            'path' => '/api/v1/users',
            'service_name' => 'api-v1',
            'status_code' => 500,
            'duration_ms' => 220,
            'memory_peak_kb' => 4096,
            'sql_count' => 4,
            'sql_duration_ms' => 12.0,
            'http_client_count' => 1,
            'is_error' => true,
            'error_message' => 'HTTP 500',
            'started_at' => now()->subMinutes(2),
        ]);

        $system = $service->collectCurrentSystemMetrics();
        $this->assertSame(PHP_VERSION, $system['php_version']);
        $this->assertArrayHasKey('cpu_percent', $system);

        $snapshot = $service->captureAndPersistSnapshot();
        $this->assertGreaterThan(0, $snapshot->id);

        $data = $service->getMetricsData('1h');
        $this->assertSame(2, $data['summary']['total_requests']);
        $this->assertSame(130.0, $data['summary']['avg_latency_ms']);
        $this->assertSame(220.0, $data['summary']['p95_latency_ms']);
        $this->assertSame(50.0, $data['summary']['error_rate_percent']);
        $this->assertCount(12, $data['series']);
        $this->assertNotEmpty($data['services']);
        $this->assertNotEmpty($data['topEndpoints']);
    }

    public function test_traces_service_queries_details_and_clears_traces(): void
    {
        $service = new ObservabilityTracesService;

        $trace = RequestTrace::query()->create([
            'trace_id' => 'trace-detail-1',
            'method' => 'GET',
            'path' => '/api/gateway/test',
            'route_name' => 'gateway.forward',
            'service_name' => 'gateway',
            'status_code' => 200,
            'duration_ms' => 250,
            'memory_peak_kb' => 3072,
            'sql_count' => 1,
            'sql_duration_ms' => 15.0,
            'http_client_count' => 1,
            'is_error' => false,
            'started_at' => now(),
        ]);

        TraceSpan::query()->create([
            'request_trace_id' => $trace->id,
            'span_id' => 'root01',
            'parent_span_id' => null,
            'component' => 'http.server',
            'operation' => 'GET /api/gateway/test',
            'status' => 'ok',
            'start_offset_ms' => 0,
            'duration_ms' => 250,
        ]);

        $slowUpstream = TraceSpan::query()->create([
            'request_trace_id' => $trace->id,
            'span_id' => 'http01',
            'parent_span_id' => 'root01',
            'component' => 'http.client',
            'operation' => 'GET upstream.test/items',
            'status' => 'ok',
            'start_offset_ms' => 20,
            'duration_ms' => 210,
        ]);

        $list = $service->getTracesData('trace-detail', 'gateway', 'GET', 'slow');
        $this->assertSame(1, $list['traces']->total());
        $this->assertSame(1, $list['summary']['slow_traces']);

        $detail = $service->getTraceDetail($trace);
        $this->assertSame($slowUpstream->id, $detail['bottleneck']->id);
        $this->assertCount(2, $detail['componentBreakdown']);

        $service->clearTraces();
        $this->assertSame(0, RequestTrace::query()->count());
    }
}
