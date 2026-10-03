<?php

namespace App\Http\Controllers;

use App\Data\FakerDefinitionData;
use App\Models\FakerDefinition;
use App\Models\SchemaPayload;
use App\Services\DynamicMockGeneratorService;
use App\Services\FakerDefinitionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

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
    public function generate(Request $request, DynamicMockGeneratorService $generator): JsonResponse
    {
        $schemaPayloadId = $request->input('schema_payload_id');
        $fakerDefinitionId = $request->input('faker_definition_id');
        $itemShortId = $request->input('item_short_id');
        $subPath = $request->input('sub_path');
        $httpMethod = strtoupper((string) $request->input('http_method', 'GET'));
        $fakerFields = $request->input('faker_fields');
        $rawSchema = $request->input('response_schema');
        $rawMock = $request->input('mock_response');

        $schemaPayload = null;
        if ($schemaPayloadId) {
            $schemaPayload = SchemaPayload::with('fakerDefinition')->find($schemaPayloadId);
        }

        if (! $schemaPayload && $itemShortId) {
            $cleanPath = ltrim((string) $subPath, '/');
            $schemaPayload = SchemaPayload::with('fakerDefinition')
                ->where('item_short_id', $itemShortId)
                ->where('sub_path', $cleanPath)
                ->where('http_method', $httpMethod)
                ->first();
        }

        $fakerDef = null;
        if ($fakerDefinitionId) {
            $fakerDef = FakerDefinition::find($fakerDefinitionId);
        }

        if (! $fakerDef && $schemaPayload) {
            $fakerDef = $schemaPayload->fakerDefinition;
        }

        if (! $fakerDef && $itemShortId) {
            $cleanPath = ltrim((string) $subPath, '/');
            $fakerDef = FakerDefinition::whereHas('schemaPayload', function ($q) use ($itemShortId, $cleanPath, $httpMethod) {
                $q->where('item_short_id', $itemShortId)
                    ->where('sub_path', $cleanPath)
                    ->where('http_method', $httpMethod);
            })->first();
        }

        $itemCount = (int) ($request->input('item_count') ?? $fakerDef?->item_count ?? 3);
        if ($itemCount <= 0) {
            $itemCount = 1;
        }
        $isArray = $request->has('is_array')
            ? (bool) $request->input('is_array')
            : ($fakerDef?->is_array ?? true);

        // Build fieldMap from faker_fields
        $fieldMap = [];
        $fieldsList = $fakerDef?->faker_fields ?: $fakerFields ?: [];
        foreach ($fieldsList as $f) {
            $fKey = (string) ($f['key'] ?? '');
            if ($fKey !== '') {
                $fieldMap[$fKey] = (string) ($f['faker_method'] ?? $f['fakerMethod'] ?? '');
            }
        }

        // 1. If target structure template exists (sample_output, mock_response, response_schema, rawMock, rawSchema)
        $targetStructure = $fakerDef?->sample_output
            ?: $rawMock
            ?: $schemaPayload?->mock_response
            ?: $rawSchema
            ?: $schemaPayload?->response_schema;

        if ($targetStructure) {
            $result = $generator->generateNestedFromStructure($targetStructure, $fieldMap, $itemCount);

            return response()->json([
                'success' => true,
                'source' => $fakerDef ? 'faker_definition_db' : ($schemaPayload ? 'schema_payload_db' : 'structure_template'),
                'label' => $fakerDef?->label ?: $schemaPayload?->label,
                'data' => $result,
            ]);
        }

        // 2. If fields exist, build realistic nested response format
        if (! empty($fieldsList)) {
            $rootStatus = 'success';
            if (isset($fieldMap['status'])) {
                $rootStatus = $generator->evaluateFakerMethod($fieldMap['status'], 'status');
            }

            $items = [];
            for ($i = 0; $i < $itemCount; $i++) {
                $item = [];
                foreach ($fieldsList as $f) {
                    $k = (string) ($f['key'] ?? '');
                    $method = (string) ($f['faker_method'] ?? $f['fakerMethod'] ?? '');
                    if ($k !== 'status' && $k !== '') {
                        $item[$k] = $generator->evaluateFakerMethod($method, $k, $i);
                    }
                }
                $items[] = $item;
            }

            return response()->json([
                'success' => true,
                'source' => 'faker_fields_nested',
                'data' => [
                    'status' => $rootStatus,
                    'data' => $items,
                ],
            ]);
        }

        // 3. Fallback generic generator
        return response()->json([
            'success' => true,
            'source' => 'fallback',
            'data' => [
                'status' => 'success',
                'data' => [
                    [
                        'id' => (string) Str::uuid(),
                        'kode' => '482',
                        'keterangan' => 'Quia voluptatem et.',
                        'deleted_at' => null,
                        'created_at' => now()->subDays(rand(30, 400))->toIso8601String(),
                        'updated_at' => now()->subDays(rand(1, 20))->toIso8601String(),
                        'jenis_tagihan' => 'voluptas',
                        'account_id' => '4.1.37.215',
                    ],
                ],
            ],
        ]);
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
