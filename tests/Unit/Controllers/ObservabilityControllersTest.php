<?php

namespace Tests\Unit\Controllers;

use App\Http\Controllers\ObservabilityLogsController;
use App\Http\Controllers\ObservabilityMetricsController;
use App\Http\Controllers\ObservabilityTracesController;
use App\Models\RequestTrace;
use App\Models\SystemMetricSnapshot;
use App\Models\TraceSpan;
use App\Services\ObservabilityLogsService;
use App\Services\ObservabilityMetricsService;
use App\Services\ObservabilityTracesService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class ObservabilityControllersTest extends TestCase
{
    use RefreshDatabase;

    public function test_logs_controller_clear_truncates_file(): void
    {
        $controller = new ObservabilityLogsController(new ObservabilityLogsService);
        $tempName = 'unit-ctrl-clear.log';
        $tempPath = storage_path('logs/'.$tempName);

        File::ensureDirectoryExists(storage_path('logs'));
        File::put($tempPath, "[2026-12-12 08:00:00] local.INFO: Sample\n");

        try {
            $request = Request::create('/observability/logs/clear', 'POST', ['file' => $tempName]);
            $response = $controller->clear($request);

            $this->assertTrue($response->isRedirect());
            $this->assertSame('', File::get($tempPath));
        } finally {
            File::delete($tempPath);
        }
    }

    public function test_metrics_controller_capture_snapshot_persists_record(): void
    {
        $controller = new ObservabilityMetricsController(new ObservabilityMetricsService);

        $response = $controller->captureSnapshot();

        $this->assertTrue($response->isRedirect());
        $this->assertSame(1, SystemMetricSnapshot::query()->count());
    }

    public function test_traces_controller_show_and_clear_manage_traces(): void
    {
        $controller = new ObservabilityTracesController(new ObservabilityTracesService);

        $trace = RequestTrace::query()->create([
            'trace_id' => 'ctrl-trace-1',
            'method' => 'GET',
            'path' => '/dashboard',
            'service_name' => 'web-app',
            'status_code' => 200,
            'duration_ms' => 35,
            'memory_peak_kb' => 1024,
            'sql_count' => 1,
            'sql_duration_ms' => 4.0,
            'http_client_count' => 0,
            'is_error' => false,
            'started_at' => now(),
        ]);

        TraceSpan::query()->create([
            'request_trace_id' => $trace->id,
            'span_id' => 'sp1',
            'parent_span_id' => null,
            'component' => 'http.server',
            'operation' => 'GET /dashboard',
            'status' => 'ok',
            'start_offset_ms' => 0,
            'duration_ms' => 35,
        ]);

        $jsonResponse = $controller->show($trace);
        $this->assertSame(200, $jsonResponse->getStatusCode());
        $payload = $jsonResponse->getData(true);
        $this->assertSame('ctrl-trace-1', $payload['trace']['trace_id']);

        $clearResponse = $controller->clear();
        $this->assertTrue($clearResponse->isRedirect());
        $this->assertSame(0, RequestTrace::query()->count());
    }
}
