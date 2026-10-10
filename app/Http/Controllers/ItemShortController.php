<?php

namespace App\Http\Controllers;

use App\Data\Validate\StoreItemShortData;
use App\Data\Validate\UpdateItemShortData;
use App\Models\ItemShort;
use App\Models\UrlAccessLog;
use App\Services\ItemShortService;
use App\Services\MasterUrlService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ItemShortController extends Controller
{
    public function __construct(
        public ItemShortService $itemShortService,
        public MasterUrlService $masterUrlService,
    ) {}

    /**
     * Show the form for creating a new item short URL.
     */
    public function create(Request $request): Response
    {
        $masterUrls = $this->masterUrlService->getMasterUrlsList();
        $selectedMasterUrlId = $request->query('master_url_id') ? (int) $request->query('master_url_id') : null;

        return Inertia::render('item-shorts/create', [
            'masterUrls' => $masterUrls,
            'selectedMasterUrlId' => $selectedMasterUrlId,
        ]);
    }

    /**
     * Store a newly created item short URL in storage.
     */
    public function store(StoreItemShortData $data): RedirectResponse
    {
        $this->itemShortService->create($data);

        return redirect()->route('master-urls.index')
            ->with('success', 'Short URL item created successfully.');
    }

    /**
     * Show the form for editing the specified item short URL.
     */
    public function edit(ItemShort $itemShort): Response
    {
        $masterUrls = $this->masterUrlService->getMasterUrlsList();

        return Inertia::render('item-shorts/edit', [
            'itemShort' => $itemShort->makeVisible(['short_token']),
            'masterUrls' => $masterUrls,
        ]);
    }

    /**
     * Update the specified item short URL in storage.
     */
    public function update(UpdateItemShortData $data, ItemShort $itemShort): RedirectResponse
    {
        $this->itemShortService->update($itemShort, $data);

        return redirect()->route('master-urls.index')
            ->with('success', 'Short URL item updated successfully.');
    }

    /**
     * Update only the allowed endpoints for the specified item short URL.
     */
    public function updateAllowedEndpoints(Request $request, ItemShort $itemShort): RedirectResponse
    {
        $validated = $request->validate([
            'allow_endpoints' => ['nullable', 'array'],
            'allow_endpoints.*' => ['string', 'max:255'],
        ]);

        $this->itemShortService->updateAllowedEndpoints(
            $itemShort,
            $validated['allow_endpoints'] ?? null
        );

        return back()->with('success', 'Allowed endpoints updated successfully.');
    }

    /**
     * Remove the specified item short URL from storage.
     */
    public function destroy(ItemShort $itemShort): RedirectResponse
    {
        $this->itemShortService->delete($itemShort);

        return redirect()->route('master-urls.index')
            ->with('success', 'Short URL item deleted successfully.');
    }

    /**
     * Display access logs/history for the specified item short URL.
     */
    public function logs(Request $request, ItemShort $itemShort): Response
    {
        $itemShort->load('masterUrl');
        if ($itemShort->masterUrl) {
            $itemShort->masterUrl->makeVisible(['original_token']);
        }

        $filters = [
            'method' => $request->query('method'),
            'status' => $request->query('status'),
            'search' => $request->query('search'),
        ];

        $logs = $this->itemShortService->getPaginatedLogs($itemShort, $filters);
        $stats = $this->itemShortService->getLogStats($itemShort);

        return Inertia::render('item-shorts/logs', [
            'itemShort' => $itemShort->makeVisible(['short_token']),
            'logs' => $logs,
            'stats' => $stats,
            'filters' => [
                'search' => (string) $request->query('search', ''),
                'method' => (string) $request->query('method', ''),
                'status' => (string) $request->query('status', ''),
            ],
        ]);
    }

    /**
     * Display schema payloads & mock management for the specified item short URL.
     */
    public function schemas(Request $request, ItemShort $itemShort): Response|JsonResponse
    {
        $itemShort->load('masterUrl');
        if ($itemShort->masterUrl) {
            $itemShort->masterUrl->makeVisible(['original_token']);
        }

        $schemas = $this->itemShortService->getSchemas($itemShort);

        if ($request->wantsJson() || $request->header('Accept') === 'application/json') {
            return response()->json([
                'itemShort' => $itemShort->makeVisible(['short_token']),
                'schemas' => $schemas,
            ]);
        }

        return Inertia::render('item-shorts/schemas', [
            'itemShort' => $itemShort->makeVisible(['short_token']),
            'schemas' => $schemas,
        ]);
    }

    /**
     * Display a specific access log entry for the specified item short URL.
     */
    public function showLog(Request $request, ItemShort $itemShort, UrlAccessLog $urlAccessLog): JsonResponse
    {
        $urlAccessLog->load('schemaPayload');

        return response()->json([
            'log' => $urlAccessLog,
        ]);
    }

    /**
     * Delete a single access log entry for the specified item short URL.
     */
    public function destroyLog(Request $request, ItemShort $itemShort, UrlAccessLog $urlAccessLog): RedirectResponse|JsonResponse
    {
        $this->itemShortService->deleteLog($itemShort, $urlAccessLog);

        if ($request->wantsJson()) {
            return response()->json([
                'message' => 'Log akses berhasil dihapus.',
            ]);
        }

        return back()->with('success', 'Log akses berhasil dihapus.');
    }
}
