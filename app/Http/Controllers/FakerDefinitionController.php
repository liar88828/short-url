<?php

namespace App\Http\Controllers;

use App\Data\Validate\FakerDefinitionData;
use App\Models\FakerDefinition;
use App\Services\FakerDefinitionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class FakerDefinitionController extends Controller
{
    public function __construct(
        public FakerDefinitionService $fakerDefinitionService
    ) {}

    /**
     * Store or update a faker definition for an item short.
     */
    public function store(FakerDefinitionData $data, Request $request): JsonResponse|RedirectResponse
    {
        $fakerDef = $this->fakerDefinitionService->storeOrUpdate($data);

        if ($request->wantsJson()) {
            return response()->json([
                'message' => 'Faker definition berhasil disimpan ke database.',
                'faker_definition' => $fakerDef,
            ]);
        }

        return back()->with('success', 'Faker definition berhasil disimpan ke database.');
    }

    /**
     * Generate dynamic mock JSON from database record, schema, or faker definition.
     */
    public function generate(Request $request): JsonResponse
    {
        $result = $this->fakerDefinitionService->generateMockData($request->all());

        return response()->json($result);
    }

    /**
     * Delete the specified faker definition.
     */
    public function destroy(Request $request, FakerDefinition $fakerDefinition): JsonResponse|RedirectResponse
    {
        $this->fakerDefinitionService->delete($fakerDefinition);

        if ($request->wantsJson()) {
            return response()->json([
                'message' => 'Faker definition berhasil dihapus.',
            ]);
        }

        return back()->with('success', 'Faker definition berhasil dihapus.');
    }
}
