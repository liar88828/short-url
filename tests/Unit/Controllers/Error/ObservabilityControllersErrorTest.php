<?php

namespace Tests\Unit\Controllers\Error;

use App\Http\Controllers\ObservabilityLogsController;
use App\Http\Controllers\ObservabilityMetricsController;
use App\Http\Controllers\ObservabilityTracesController;
use App\Models\RequestTrace;
use App\Services\ObservabilityLogsService;
use App\Services\ObservabilityMetricsService;
use App\Services\ObservabilityTracesService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Inertia\Response as InertiaResponse;
use Tests\TestCase;

class ObservabilityControllersErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_logs_controller_handles_invalid_tab_traversal_file_and_missing_clear_file(): void
    {
        $controller = new ObservabilityLogsController(new ObservabilityLogsService);

        $indexResp = $controller->index(Request::create('/observability/logs', 'GET', [
            'tab' => 'invalid-tab',
            'file' => '../../.env',
            'level' => 'error',
            'search' => 'definitely-not-found',
        ]));
        $this->assertInstanceOf(InertiaResponse::class, $indexResp);

        $clearResp = $controller->clear(Request::create('/observability/logs/clear', 'POST', [
            'file' => 'missing-file.log',
        ]));
        $this->assertTrue($clearResp->isRedirect());
        $this->assertSame('File log tidak ditemukan.', session('error'));
    }

    public function test_metrics_controller_handles_invalid_range_and_snapshot_on_empty_traffic(): void
    {
        $controller = new ObservabilityMetricsController(new ObservabilityMetricsService);

        $indexResp = $controller->index(Request::create('/observability/metrics', 'GET', [
            'range' => '999y',
        ]));
        $this->assertInstanceOf(InertiaResponse::class, $indexResp);

        $snapshotResp = $controller->captureSnapshot();
        $this->assertTrue($snapshotResp->isRedirect());
    }

    public function test_traces_controller_handles_error_filters_empty_spans_show_and_clear(): void
    {
        $controller = new ObservabilityTracesController(new ObservabilityTracesService);

        $indexResp = $controller->index(Request::create('/observability/traces', 'GET', [
            'status' => '5xx',
            'service' => 'api-v1',
            'search' => 'no-match',
        ]));
        $this->assertInstanceOf(InertiaResponse::class, $indexResp);

        $trace = RequestTrace::query()->create([
            'trace_id' => 'err-ctrl-trace',
            'method' => 'POST',
            'path' => '/api/v1/fail',
            'service_name' => 'api-v1',
            'status_code' => 500,
            'duration_ms' => 120,
            'memory_peak_kb' => 1024,
            'sql_count' => 0,
            'sql_duration_ms' => 0,
            'http_client_count' => 0,
            'is_error' => true,
            'error_message' => 'HTTP 500',
            'started_at' => now(),
        ]);

        $showResp = $controller->show($trace);
        $this->assertSame(200, $showResp->getStatusCode());
        $this->assertNull($showResp->getData(true)['bottleneck']);

        $clearResp = $controller->clear();
        $this->assertTrue($clearResp->isRedirect());
        $this->assertSame(0, RequestTrace::query()->count());
    }
}
