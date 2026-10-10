<?php

namespace App\Services;

use App\Data\Validate\SchemaPayloadData;
use App\Data\Validate\ToggleMockData;
use App\Models\FakerDefinition;
use App\Models\ItemShort;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class SchemaPayloadService
{
    public function __construct(
        private readonly ?FakerDefinitionService $fakerDefinitionService = null,
    ) {}

    /**
     * Get paginated schema payloads with filtering.
     *
     * @param  array{search?: ?string, method?: ?string, item_short_id?: ?int|string, mock_status?: ?string}  $filters
     */
    public function getPaginatedSchemas(array $filters = [], int $perPage = 15): LengthAwarePaginator
    {
        $query = SchemaPayload::query()
            ->with(['itemShort.masterUrl', 'validator:id,name,email'])
            ->withCount('accessLogs')
            ->orderByDesc('updated_at');

        if (! empty($filters['method'])) {
            $query->where('http_method', strtoupper((string) $filters['method']));
        }

        if (! empty($filters['item_short_id'])) {
            $query->where('item_short_id', (int) $filters['item_short_id']);
        }

        if (! empty($filters['mock_status'])) {
            $status = (string) $filters['mock_status'];
            if ($status === 'mock_enabled') {
                $query->where('is_mock_enabled', true);
            } elseif ($status === 'mock_disabled') {
                $query->where('is_mock_enabled', false);
            } elseif ($status === 'validated') {
                $query->whereNotNull('validated_at');
            } elseif ($status === 'unvalidated') {
                $query->whereNull('validated_at');
            }
        }

        if (! empty($filters['search'])) {
            $search = (string) $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('sub_path', 'like', "%{$search}%")
                    ->orWhere('label', 'like', "%{$search}%")
                    ->orWhere('notes', 'like', "%{$search}%")
                    ->orWhereHas('itemShort', function ($qShort) use ($search) {
                        $qShort->where('short_name', 'like', "%{$search}%")
                            ->orWhere('short_url', 'like', "%{$search}%");
                    });
            });
        }

        return $query->paginate($perPage)->withQueryString();
    }

    /**
     * Get aggregate statistics for schemas and logs.
     *
     * @return array{total: int, mock_enabled: int, validated: int, total_hits: int}
     */
    public function getStats(): array
    {
        return [
            'total' => SchemaPayload::count(),
            'mock_enabled' => SchemaPayload::where('is_mock_enabled', true)->count(),
            'validated' => SchemaPayload::whereNotNull('validated_at')->count(),
            'total_hits' => UrlAccessLog::whereNotNull('schema_payload_id')->count(),
        ];
    }

    /**
     * Store or update a schema payload / mock response and associate unlinked access logs.
     *
     * @param  SchemaPayloadData|array{
     *     id?: ?int,
     *     item_short_id: int|string,
     *     sub_path?: ?string,
     *     http_method: string,
     *     response_schema?: ?array,
     *     mock_response?: mixed,
     *     mock_status_code?: ?int,
     *     is_mock_enabled?: ?bool,
     *     is_validated?: ?bool,
     *     validated_by_me?: ?bool,
     *     label?: ?string,
     *     notes?: ?string
     * }  $data
     */
    public function storeOrUpdate(SchemaPayloadData|array $data, ?int $userId = null): SchemaPayload
    {
        if (is_array($data)) {
            $data = SchemaPayloadData::from($data);
        }

        $subPath = ltrim((string) ($data->sub_path ?? ''), '/');
        $httpMethod = strtoupper($data->http_method);
        $itemShortId = (int) $data->item_short_id;

        $mockResponse = $data->mock_response;
        if (is_string($mockResponse)) {
            $decoded = json_decode($mockResponse, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $mockResponse = $decoded;
            }
        }

        $isValidated = (bool) ($data->is_validated || $data->validated_by_me);

        $existing = SchemaPayload::where('item_short_id', $itemShortId)
            ->where('sub_path', $subPath)
            ->where('http_method', $httpMethod)
            ->first();

        if ($existing) {
            // If explicit ID is provided and matches (deliberate edit from modal), update it
            if (! empty($data->id) && (int) $data->id === $existing->id) {
                $existing->update([
                    'response_schema' => $data->response_schema ?? $existing->response_schema,
                    'mock_response' => $mockResponse ?? $existing->mock_response,
                    'mock_faker' => $data->mock_faker ?? $existing->mock_faker,
                    'mock_status_code' => (int) ($data->mock_status_code ?? $existing->mock_status_code),
                    'is_mock_enabled' => $data->is_mock_enabled ?? $existing->is_mock_enabled,
                    'use_faker' => $data->use_faker ?? $existing->use_faker,
                    'is_cache' => $data->is_cache ?? $existing->is_cache,
                    'validated_by' => $isValidated ? $userId : $existing->validated_by,
                    'validated_at' => $isValidated ? now() : $existing->validated_at,
                    'label' => $data->label ?? $existing->label,
                    'notes' => $data->notes ?? $existing->notes,
                ]);
            }
            $schemaPayload = $existing;
        } else {
            $schemaPayload = SchemaPayload::create([
                'item_short_id' => $itemShortId,
                'sub_path' => $subPath,
                'http_method' => $httpMethod,
                'response_schema' => $data->response_schema,
                'mock_response' => $mockResponse,
                'mock_faker' => $data->mock_faker,
                'mock_status_code' => (int) ($data->mock_status_code ?? 200),
                'is_mock_enabled' => (bool) $data->is_mock_enabled,
                'use_faker' => (bool) ($data->use_faker ?? false),
                'is_cache' => (bool) ($data->is_cache ?? false),
                'validated_by' => $isValidated ? $userId : null,
                'validated_at' => $isValidated ? now() : null,
                'label' => $data->label,
                'notes' => $data->notes,
            ]);
        }

        // Associate matching past access logs with this schema payload
        $itemShort = $schemaPayload->itemShort ?? ItemShort::find($itemShortId);
        if ($itemShort) {
            UrlAccessLog::where('short_url', $itemShort->short_url)
                ->where('request_path', 'like', "%{$subPath}%")
                ->whereNull('schema_payload_id')
                ->update(['schema_payload_id' => $schemaPayload->id]);
        }

        // Auto-sync faker definition only if one does not already exist or if mock_faker is explicitly provided
        $hasFakerDef = FakerDefinition::where('schema_payload_id', $schemaPayload->id)->exists();
        if (! $hasFakerDef || ! empty($schemaPayload->mock_faker)) {
            $this->fakerDefinitionService?->syncFromSchemaPayload($schemaPayload);
        }

        return $schemaPayload;
    }

    /**
     * Toggle mock mode for a schema payload.
     */
    public function toggleMock(
        SchemaPayload $schemaPayload,
        ToggleMockData|bool $data,
        mixed $mockResponse = null,
        ?int $userId = null
    ): SchemaPayload {
        if ($data instanceof ToggleMockData) {
            $isMockEnabled = $data->is_mock_enabled;
            $mockResponse = $data->mock_response ?? $mockResponse;
        } else {
            $isMockEnabled = (bool) $data;
        }

        $updates = [
            'is_mock_enabled' => $isMockEnabled,
        ];

        if ($data instanceof ToggleMockData && $data->use_faker !== null) {
            $updates['use_faker'] = $data->use_faker;
        }

        if ($data instanceof ToggleMockData && $data->is_cache !== null) {
            $updates['is_cache'] = $data->is_cache;
        }

        if ($isMockEnabled && $schemaPayload->validated_at === null) {
            $updates['validated_by'] = $userId;
            $updates['validated_at'] = now();
        }

        if ($mockResponse !== null) {
            if (is_string($mockResponse)) {
                $decoded = json_decode($mockResponse, true);
                if (json_last_error() === JSON_ERROR_NONE) {
                    $mockResponse = $decoded;
                }
            }
            $updates['mock_response'] = $mockResponse;
        }

        $schemaPayload->update($updates);

        if (! empty($schemaPayload->use_faker) || ! empty($schemaPayload->mock_faker)) {
            $hasExistingFaker = FakerDefinition::where('schema_payload_id', $schemaPayload->id)->exists();
            if (! $hasExistingFaker) {
                $this->fakerDefinitionService?->syncFromSchemaPayload($schemaPayload);
            }
        }

        return $schemaPayload;
    }

    /**
     * Delete the specified schema payload.
     */
    public function delete(SchemaPayload $schemaPayload): bool
    {
        return (bool) $schemaPayload->delete();
    }
}
