<?php

namespace App\Services;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class DashboardService
{
    /**
     * Get aggregate statistics for the dashboard.
     *
     * @return array<string, mixed>
     */
    public function getStats(?Carbon $now = null): array
    {
        $now = $now ?? Carbon::now();
        $startOfToday = $now->copy()->startOfDay();

        $totalMasterUrls = MasterUrl::count();
        $totalItemShorts = ItemShort::count();
        $activeItemShorts = ItemShort::active()->count();

        $totalSchemas = SchemaPayload::count();
        $mockEnabledSchemas = SchemaPayload::where('is_mock_enabled', true)->count();
        $validatedSchemas = SchemaPayload::whereNotNull('validated_at')->count();

        $totalRequests = UrlAccessLog::count();
        $todayRequests = UrlAccessLog::where('accessed_at', '>=', $startOfToday)->count();

        $successCount = UrlAccessLog::whereBetween('response_status', [200, 299])->count();
        $successRate = $totalRequests > 0 ? round(($successCount / $totalRequests) * 100, 1) : 100.0;

        $avgDuration = UrlAccessLog::whereNotNull('duration_ms')->avg('duration_ms');
        $avgDurationMs = $avgDuration !== null ? round((float) $avgDuration, 1) : 0.0;

        $mockHitsCount = UrlAccessLog::whereNotNull('schema_payload_id')->count();
        $realHitsCount = $totalRequests - $mockHitsCount;

        return [
            'total_master_urls' => $totalMasterUrls,
            'total_item_shorts' => $totalItemShorts,
            'active_item_shorts' => $activeItemShorts,
            'total_schemas' => $totalSchemas,
            'mock_enabled_schemas' => $mockEnabledSchemas,
            'validated_schemas' => $validatedSchemas,
            'total_requests' => $totalRequests,
            'today_requests' => $todayRequests,
            'success_rate' => $successRate,
            'avg_duration_ms' => $avgDurationMs,
            'mock_hits' => $mockHitsCount,
            'real_hits' => $realHitsCount,
        ];
    }

    /**
     * Get daily traffic summary for the past N days.
     *
     * @return array<int, array{date: string, label: string, dayName: string, total: int, success: int, errors: int}>
     */
    public function getTrafficDays(int $days = 7, ?Carbon $now = null): array
    {
        $now = $now ?? Carbon::now();
        $trafficDays = [];

        for ($i = $days - 1; $i >= 0; $i--) {
            $dayDate = $now->copy()->subDays($i);
            $dayStart = $dayDate->copy()->startOfDay();
            $dayEnd = $dayDate->copy()->endOfDay();

            $dayTotal = UrlAccessLog::whereBetween('accessed_at', [$dayStart, $dayEnd])->count();
            $daySuccess = UrlAccessLog::whereBetween('accessed_at', [$dayStart, $dayEnd])
                ->whereBetween('response_status', [200, 299])
                ->count();
            $dayErrors = UrlAccessLog::whereBetween('accessed_at', [$dayStart, $dayEnd])
                ->where('response_status', '>=', 400)
                ->count();

            $trafficDays[] = [
                'date' => $dayDate->format('Y-m-d'),
                'label' => $dayDate->translatedFormat('d M'),
                'dayName' => $dayDate->translatedFormat('D'),
                'total' => $dayTotal,
                'success' => $daySuccess,
                'errors' => $dayErrors,
            ];
        }

        return $trafficDays;
    }

    /**
     * Get recent gateway access logs.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function getRecentLogs(int $limit = 8): Collection
    {
        return UrlAccessLog::with(['schemaPayload.itemShort:id,short_name,short_url'])
            ->orderByDesc('accessed_at')
            ->limit($limit)
            ->get()
            ->map(function (UrlAccessLog $log) {
                return [
                    'id' => $log->id,
                    'item_short_id' => $log->schemaPayload?->item_short_id,
                    'short_name' => $log->schemaPayload?->itemShort?->short_name,
                    'short_url' => $log->short_url,
                    'sub_path' => $log->sub_path,
                    'http_method' => $log->http_method,
                    'request_path' => $log->request_path,
                    'response_status' => $log->response_status,
                    'duration_ms' => $log->duration_ms,
                    'is_mock' => $log->schema_payload_id !== null,
                    'accessed_at' => $log->accessed_at?->toISOString(),
                ];
            });
    }

    /**
     * Get top active item shorts with their metrics and schema status.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function getTopItemShorts(int $limit = 5): Collection
    {
        return ItemShort::with([
            'masterUrl:id,original_name,original_url',
            'schemaPayloads:id,item_short_id,sub_path,http_method,is_mock_enabled',
        ])
            ->withCount('urlAccessLogs')
            ->latest()
            ->limit($limit)
            ->get()
            ->map(function (ItemShort $item) {
                $mockCount = $item->schemaPayloads->where('is_mock_enabled', true)->count();
                $totalSchemas = $item->schemaPayloads->count();

                return [
                    'id' => $item->id,
                    'short_name' => $item->short_name,
                    'short_url' => $item->short_url,
                    'master_name' => $item->masterUrl?->original_name,
                    'target_url' => $item->masterUrl?->original_url,
                    'total_logs' => $item->url_access_logs_count,
                    'total_schemas' => $totalSchemas,
                    'mock_count' => $mockCount,
                    'expired_at' => $item->expired_at?->toISOString(),
                    'is_expired' => $item->isExpired(),
                ];
            });
    }

    /**
     * Get all consolidated data required for the analytics dashboard.
     *
     * @return array{
     *     stats: array<string, mixed>,
     *     trafficDays: array<int, array{date: string, label: string, dayName: string, total: int, success: int, errors: int}>,
     *     recentLogs: Collection<int, array<string, mixed>>,
     *     topItemShorts: Collection<int, array<string, mixed>>
     * }
     */
    public function getDashboardData(): array
    {
        $now = Carbon::now();

        return [
            'stats' => $this->getStats($now),
            'trafficDays' => $this->getTrafficDays(7, $now),
            'recentLogs' => $this->getRecentLogs(8),
            'topItemShorts' => $this->getTopItemShorts(5),
        ];
    }
}
