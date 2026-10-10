<?php

namespace App\Http\Controllers;

use App\Data\Validate\StoreMasterUrlData;
use App\Data\Validate\UpdateMasterUrlData;
use App\Models\MasterUrl;
use App\Services\MasterUrlService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class MasterUrlController extends Controller
{
    public function __construct(
        public MasterUrlService $masterUrlService
    ) {}

    /**
     * Display a listing of master URLs and their short items.
     */
    public function index(): Response
    {
        $masterUrls = $this->masterUrlService->getPaginatedMasterUrls(10);

        return Inertia::render('master-urls/index', [
            'masterUrls' => $masterUrls,
        ]);
    }

    /**
     * Show the form for creating a new master URL.
     */
    public function create(): Response
    {
        return Inertia::render('master-urls/create');
    }

    /**
     * Store a newly created master URL in storage.
     */
    public function store(StoreMasterUrlData $data): RedirectResponse
    {
        $this->masterUrlService->create($data);

        return redirect()->route('master-urls.index')
            ->with('success', 'Master URL created successfully.');
    }

    /**
     * Show the form for editing the specified master URL.
     */
    public function edit(MasterUrl $masterUrl): Response
    {
        return Inertia::render('master-urls/edit', [
            'masterUrl' => $this->masterUrlService->prepareForEdit($masterUrl),
        ]);
    }

    /**
     * Update the specified master URL in storage.
     */
    public function update(UpdateMasterUrlData $data, MasterUrl $masterUrl): RedirectResponse
    {
        $this->masterUrlService->update($masterUrl, $data);

        return redirect()->route('master-urls.index')
            ->with('success', 'Master URL updated successfully.');
    }

    /**
     * Remove the specified master URL from storage.
     */
    public function destroy(MasterUrl $masterUrl): RedirectResponse
    {
        $this->masterUrlService->delete($masterUrl);

        return redirect()->route('master-urls.index')
            ->with('success', 'Master URL deleted successfully.');
    }
}
