<?php

namespace App\Http\Controllers;

use App\Services\ObservabilityMetricsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ObservabilityMetricsController extends Controller
{
    public function __construct(
        public ObservabilityMetricsService $metricsService,
    ) {}

    /**
     * Display system resource and HTTP performance metrics over time.
     */
    public function index(Request $request): Response
    {
        $range = $request->string('range', '1h')->toString();
        if (! in_array($range, ['15m', '1h', '6h', '24h', '7d'], true)) {
            $range = '1h';
        }

        return Inertia::render('observability/metrics/index', $this->metricsService->getMetricsData($range));
    }

    /**
     * Capture an on-demand system resource snapshot.
     */
    public function captureSnapshot(): RedirectResponse
    {
        $this->metricsService->captureAndPersistSnapshot();

        return back()->with('success', 'Snapshot metrik sistem berhasil direkam.');
    }
}
