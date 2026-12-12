<?php

namespace App\Http\Controllers;

use App\Models\RequestTrace;
use App\Services\ObservabilityTracesService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ObservabilityTracesController extends Controller
{
    public function __construct(
        public ObservabilityTracesService $tracesService,
    ) {}

    /**
     * Display distributed request traces and span overview.
     */
    public function index(Request $request): Response
    {
        $search = $request->string('search', '')->toString();
        $service = $request->string('service', 'all')->toString();
        $method = $request->string('method', 'all')->toString();
        $status = $request->string('status', 'all')->toString();

        $data = $this->tracesService->getTracesData($search, $service, $method, $status);

        return Inertia::render('observability/traces/index', [
            'traces' => $data['traces'],
            'summary' => $data['summary'],
            'filters' => [
                'search' => $search,
                'service' => $service,
                'method' => $method,
                'status' => $status,
            ],
        ]);
    }

    /**
     * Return detailed spans and bottleneck inspection for a single trace.
     */
    public function show(RequestTrace $requestTrace): JsonResponse
    {
        return response()->json($this->tracesService->getTraceDetail($requestTrace));
    }

    /**
     * Clear all stored traces.
     */
    public function clear(): RedirectResponse
    {
        $this->tracesService->clearTraces();

        return back()->with('success', 'Semua distributed trace berhasil dihapus.');
    }
}
