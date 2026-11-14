<?php

namespace App\Services;

use App\Data\Validate\SchemaPayloadData;
use App\Models\ItemShort;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class SchemaPayloadService
{
    /**
     * Get paginated schema payloads with filtering.
     *
     * @param  array{search?: ?string, method?: ?string, item_short_id?: ?int|string, status?: ?string}  $filters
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

        if (! empty($filters['status'])) {
            $status = (string) $filters['status'];
            if ($status === 'validated') {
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
     * @return array{total: int, validated: int, total_hits: int}
     */
    public function getStats(): array
    {
        return [
            'total' => SchemaPayload::count(),
            'validated' => SchemaPayload::whereNotNull('validated_at')->count(),
            'total_hits' => UrlAccessLog::whereNotNull('schema_payload_id')->count(),
        ];
    }

    /**
     * Store or update a schema payload and associate unlinked access logs.
     *
     * @param  SchemaPayloadData|array{
     *     id?: ?int,
     *     item_short_id: int|string,
     *     sub_path?: ?string,
     *     http_method: string,
     *     response_schema?: ?array,
     *     is_cache?: ?bool,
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

        $rawSubPath = ltrim((string) ($data->sub_path ?? ''), '/');
        $subPath = trim(explode('?', $rawSubPath)[0], '/');
        $httpMethod = strtoupper($data->http_method);
        $itemShortId = (int) $data->item_short_id;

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
                    'is_cache' => $data->is_cache ?? $existing->is_cache,
                    'validated_by' => $isValidated ? $userId : $existing->validated_by,
                    'validated_at' => $isValidated ? now() : $existing->validated_at,
                    'label' => $data->label ?? $existing->label,
                    'notes' => $data->notes ?? $existing->notes,
                ]);
            } elseif ($existing->response_schema === null && $data->response_schema !== null) {
                $existing->update([
                    'response_schema' => $data->response_schema,
                    'validated_by' => $isValidated ? $userId : $existing->validated_by,
                    'validated_at' => ($isValidated && $existing->validated_at === null) ? now() : $existing->validated_at,
                ]);
            }
            $schemaPayload = $existing;
        } else {
            $schemaPayload = SchemaPayload::create([
                'item_short_id' => $itemShortId,
                'sub_path' => $subPath,
                'http_method' => $httpMethod,
                'response_schema' => $data->response_schema,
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
