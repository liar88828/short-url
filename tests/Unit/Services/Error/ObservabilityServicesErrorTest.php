<?php

namespace Tests\Unit\Services\Error;

use App\Models\RequestTrace;
use App\Services\ObservabilityLogsService;
use App\Services\ObservabilityMetricsService;
use App\Services\ObservabilityTracesService;
use App\Services\TraceCollector;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class ObservabilityServicesErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_logs_service_handles_missing_files_traversal_and_malformed_lines(): void
    {
        $service = new ObservabilityLogsService;

        $this->assertIsArray($service->listLogFiles());
        $this->assertNull($service->resolveSafeLogPath('../../.env'));
        $this->assertNull($service->resolveSafeLogPath('nonexistent.log'));
        $this->assertFalse($service->clearLogFile('nonexistent.log'));

        $emptyResult = $service->getSystemLogs('nonexistent.log', 'error', 'anything');
        $this->assertSame(0, $emptyResult['meta']['total']);

        $tempName = 'unit-error-path.log';
        $tempPath = storage_path('logs/'.$tempName);
        File::put($tempPath, "Unformatted stray line\n[2026-12-12 09:00:00] local.ERROR: Broken {invalid json}\n");

        try {
            $parsed = $service->getSystemLogs($tempName, 'error', 'Broken');
            $this->assertSame(1, $parsed['meta']['total']);
        } finally {
            File::delete($tempPath);
        }

        $this->assertSame(0, $service->getGatewayLogs('not-found', 'error')->total());
        $this->assertSame(0, $service->getSsoLogs('not-found', 'FAILURE')->total());
    }

    public function test_metrics_service_handles_empty_window_and_invalid_range_fallback(): void
    {
        $service = new ObservabilityMetricsService;

        $system = $service->collectCurrentSystemMetrics();
        $this->assertArrayHasKey('db_driver', $system);

        $snapshot = $service->captureAndPersistSnapshot();
        $this->assertSame(0.0, $snapshot->error_rate_percent);

        $data = $service->getMetricsData('invalid-range');
        $this->assertSame(0, $data['summary']['total_requests']);
        $this->assertSame(0.0, $data['summary']['p99_latency_ms']);
    }

    public function test_traces_service_handles_missing_matches_errors_and_clear(): void
    {
        $service = new ObservabilityTracesService;

        $errorTrace = RequestTrace::query()->create([
            'trace_id' => 'err-trace-1',
            'method' => 'POST',
            'path' => '/api/v1/broken',
            'service_name' => 'api-v1',
            'status_code' => 500,
            'duration_ms' => 450,
            'memory_peak_kb' => 2048,
            'sql_count' => 1,
            'sql_duration_ms' => 5.0,
            'http_client_count' => 1,
            'is_error' => true,
            'error_message' => 'HTTP 500',
            'started_at' => now(),
        ]);

        $notFound = $service->getTracesData('does-not-exist', 'api-v1', 'POST', 'errors');
        $this->assertSame(0, $notFound['traces']->total());

        $detail = $service->getTraceDetail($errorTrace);
        $this->assertNull($detail['bottleneck']);

        $service->clearTraces();
        $this->assertSame(0, RequestTrace::query()->count());
    }

    public function test_trace_collector_ignores_inactive_calls_and_records_errors(): void
    {
        $collector = new TraceCollector;

        // When inactive, these must safely no-op without failing
        $this->assertFalse($collector->isActive());
        $collector->recordDbQuery('SELECT 1', 10.0, 'sqlite');
        $collector->startHttpClient('k', 'GET', 'https://example.com');
        $collector->finishHttpClient('k', 'GET', 'https://example.com', 500, 'Timeout');
        $collector->addSpan('cache', 'miss', 0, 1, 'error');
        $this->assertSame('', $collector->getTraceId());

        $req = Request::create('/api/fail', 'POST', [], [], [], ['HTTP_X_TRACE_ID' => '!!!']);
        $collector->start($req);
        $this->assertNotEmpty($collector->getTraceId());

        $collector->finishHttpClient('orphan-key', 'POST', 'https://bad.test/fail', null, 'Connection refused');
        $collector->finish($req, new Response('', 500), new RuntimeException('Fatal error'));

        $trace = RequestTrace::query()->where('trace_id', $collector->getTraceId())->first();
        $this->assertNotNull($trace);
        $this->assertTrue($trace->is_error);
        $this->assertSame('Fatal error', $trace->error_message);
    }
}
