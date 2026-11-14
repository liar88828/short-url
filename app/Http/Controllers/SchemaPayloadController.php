<?php

namespace App\Http\Controllers;

use App\Data\Validate\SchemaPayloadData;
use App\Models\SchemaPayload;
use App\Services\ItemShortService;
use App\Services\SchemaPayloadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SchemaPayloadController extends Controller
{
    public function __construct(
        public SchemaPayloadService $schemaPayloadService,
        public ItemShortService $itemShortService,
    ) {}

    /**
     * Display a listing of all endpoint schema payloads across URL gateways.
     */
    public function index(Request $request): Response
    {
        $filters = [
            'search' => (string) $request->query('search', ''),
            'method' => (string) $request->query('method', ''),
            'item_short_id' => (string) $request->query('item_short_id', ''),
            'status' => (string) $request->query('status', ''),
        ];

        $schemas = $this->schemaPayloadService->getPaginatedSchemas($filters);
        $itemShorts = $this->itemShortService->getItemShortsList();
        $stats = $this->schemaPayloadService->getStats();

        // dd('test');
        return Inertia::render('schemas/index', [
            'schemas' => $schemas,
            'itemShorts' => $itemShorts,
            'filters' => $filters,
            'stats' => $stats,
        ]);
    }

    /**
     * Store or update a schema payload for an item short URL.
     */
    public function store(SchemaPayloadData $data, Request $request): RedirectResponse|JsonResponse
    {
        $schemaPayload = $this->schemaPayloadService->storeOrUpdate(
            $data,
            $request->user()?->id
        );

        if ($request->wantsJson()) {
            return response()->json([
                'message' => 'Schema Payload berhasil disimpan.',
                'schema_payload' => $schemaPayload,
            ]);
        }

        return back()->with('success', 'Schema Payload berhasil disimpan.');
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
