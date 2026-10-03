<?php

namespace App\Http\Controllers;

use App\Data\SchemaPayloadData;
use App\Data\ToggleMockData;
use App\Models\ItemShort;
use App\Models\SchemaPayload;
use App\Services\SchemaPayloadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SchemaPayloadController extends Controller
{
    public function __construct(
        public SchemaPayloadService $schemaPayloadService
    ) {}

    /**
     * Display a listing of all endpoint schema payloads & mocks across URL gateways.
     */
    public function index(Request $request): Response
    {
        $filters = [
            'search' => (string) $request->query('search', ''),
            'method' => (string) $request->query('method', ''),
            'item_short_id' => (string) $request->query('item_short_id', ''),
            'mock_status' => (string) $request->query('mock_status', ''),
        ];

        $schemas = $this->schemaPayloadService->getPaginatedSchemas($filters);

        $itemShorts = ItemShort::with('masterUrl:id,original_name,original_url')
            ->orderBy('short_name')
            ->get(['id', 'master_url_id', 'short_name', 'short_url', 'allow_method']);

        $stats = $this->schemaPayloadService->getStats();

        return Inertia::render('schemas/index', [
            'schemas' => $schemas,
            'itemShorts' => $itemShorts,
            'filters' => $filters,
            'stats' => $stats,
        ]);
    }

    /**
     * Store or update a schema payload / mock response for an item short URL.
     */
    public function store(SchemaPayloadData $data, Request $request): RedirectResponse|JsonResponse
    {
        $schemaPayload = $this->schemaPayloadService->storeOrUpdate(
            $data,
            $request->user()?->id
        );

        if ($request->wantsJson()) {
            return response()->json([
                'message' => 'Schema Payload & Mock Response berhasil disimpan.',
                'schema_payload' => $schemaPayload,
            ]);
        }

        return back()->with('success', 'Schema Payload & Mock Response berhasil disimpan.');
    }

    /**
     * Toggle the mock mode (Real Target Source vs Fake Mock Data) for the schema payload.
     */
    public function toggleMock(ToggleMockData $data, SchemaPayload $schemaPayload, Request $request): RedirectResponse|JsonResponse
    {
        $updatedSchema = $this->schemaPayloadService->toggleMock(
            $schemaPayload,
            $data,
            userId: $request->user()?->id
        );

        $message = $updatedSchema->is_mock_enabled
            ? 'Endpoint dialihkan ke data Fake / Mock.'
            : 'Endpoint dialihkan ke sumber Real / Asli.';

        if ($request->wantsJson()) {
            return response()->json([
                'message' => $message,
                'is_mock_enabled' => $updatedSchema->is_mock_enabled,
                'schema_payload' => $updatedSchema,
            ]);
        }

        return back()->with('success', $message);
    }

    /**
     * Remove the specified schema payload.
     */
    public function destroy(SchemaPayload $schemaPayload): RedirectResponse
    {
        $this->schemaPayloadService->delete($schemaPayload);

        return back()->with('success', 'Schema Payload berhasil dihapus.');
    }
}
