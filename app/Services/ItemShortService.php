<?php

namespace App\Services;

use App\Data\StoreItemShortData;
use App\Data\UpdateItemShortData;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\UrlAccessLog;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

class ItemShortService
{
    /**
     * Get list of master URLs for dropdown / selection.
     */
    public function getMasterUrlsList(): Collection
    {
        return MasterUrl::select('id', 'original_name', 'original_url')
            ->orderBy('original_name')
            ->get();
    }

    /**
     * Store a newly created item short URL.
     *
     * @param  StoreItemShortData|array<string, mixed>  $data
     */
    public function create(StoreItemShortData|array $data): ItemShort
    {
        $attributes = $data instanceof StoreItemShortData ? $data->toArray() : $data;

        return ItemShort::create($attributes);
    }

    /**
     * Update the specified item short URL.
     *
     * @param  UpdateItemShortData|array<string, mixed>  $data
     */
    public function update(ItemShort $itemShort, UpdateItemShortData|array $data): ItemShort
    {
        $attributes = $data instanceof UpdateItemShortData ? $data->toArray() : $data;

        $itemShort->update($attributes);

        return $itemShort;
    }

    /**
     * Update allowed endpoints for an item short.
     *
     * @param  array<int, string>|null  $allowEndpoints
     */
    public function updateAllowedEndpoints(ItemShort $itemShort, ?array $allowEndpoints): ItemShort
    {
        $itemShort->update([
            'allow_endpoints' => $allowEndpoints,
        ]);

        return $itemShort;
    }

    /**
     * Delete the specified item short URL.
     */
    public function delete(ItemShort $itemShort): bool
    {
        return (bool) $itemShort->delete();
    }

    /**
     * Get paginated access logs for an item short with filtering.
     *
     * @param  array{method?: ?string, status?: ?string, search?: ?string}  $filters
     */
    /**
     * Get paginated access logs for an item short with filtering.
     *
     * @param  array{method?: ?string, status?: ?string, search?: ?string}  $filters
     */
    public function getPaginatedLogs(ItemShort $itemShort, array $filters = [], int $perPage = 20): LengthAwarePaginator
    {
        $query = UrlAccessLog::query()
            ->where('short_url', $itemShort->short_url)
            ->with('schemaPayload')
            ->orderByDesc('accessed_at');

        if (! empty($filters['method'])) {
            $method = strtoupper((string) $filters['method']);
            $query->whereHas('schemaPayload', function ($q) use ($method) {
                $q->where('http_method', $method);
            });
        }

        if (! empty($filters['status'])) {
            $status = (string) $filters['status'];
            if ($status === 'success') {
                $query->whereBetween('response_status', [200, 399]);
            } elseif ($status === 'failed') {
                $query->where(function ($q) {
                    $q->whereNull('response_status')
                        ->orWhere('response_status', '>=', 400);
                });
            }
        }

        if (! empty($filters['search'])) {
            $search = (string) $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('request_path', 'like', "%{$search}%")
                    ->orWhere('ip_address', 'like', "%{$search}%")
                    ->orWhere('failure_reason', 'like', "%{$search}%")
                    ->orWhereHas('schemaPayload', function ($qSchema) use ($search) {
                        $qSchema->where('sub_path', 'like', "%{$search}%");
                    });
            });
        }

        return $query->paginate($perPage)->withQueryString();
    }

    /**
     * Get overview access log statistics for an item short.
     *
     * @return array{total: int, success: int, failed: int, avg_duration_ms: int}
     */
    public function getLogStats(ItemShort $itemShort): array
    {
        $baseQuery = UrlAccessLog::where('short_url', $itemShort->short_url);
        $totalLogs = (clone $baseQuery)->count();
        $successfulLogs = (clone $baseQuery)->whereBetween('response_status', [200, 399])->count();
        $failedLogs = (clone $baseQuery)->where(function ($q) {
            $q->whereNull('response_status')->orWhere('response_status', '>=', 400);
        })->count();
        $avgDuration = (int) round((clone $baseQuery)->whereNotNull('duration_ms')->avg('duration_ms') ?? 0);

        return [
            'total' => $totalLogs,
            'success' => $successfulLogs,
            'failed' => $failedLogs,
            'avg_duration_ms' => $avgDuration,
        ];
    }

    /**
     * Get all schemas associated with an item short.
     */
    public function getSchemas(ItemShort $itemShort): Collection
    {
        return $itemShort->schemaPayloads()
            ->with(['validator:id,name,email'])
            ->withCount('accessLogs')
            ->orderByDesc('updated_at')
            ->get();
    }

    /**
     * Delete an access log belonging to the specified item short URL.
     */
    public function deleteLog(ItemShort $itemShort, UrlAccessLog $urlAccessLog): bool
    {
        if ($urlAccessLog->short_url !== $itemShort->short_url && $urlAccessLog->schemaPayload?->item_short_id !== $itemShort->id) {
            abort(404);
        }

        return (bool) $urlAccessLog->delete();
    }
}
