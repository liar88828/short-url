<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;

/**
 * @property int $id
 * @property bool $is_log_enabled
 * @property bool $is_cache_enabled
 * @property int $cache_ttl_seconds
 * @property bool $is_api_v1_schema_enabled
 * @property bool $is_api_v1_log_enabled
 * @property bool $is_api_v1_cache_enabled
 * @property int $api_v1_cache_ttl_seconds
 * @property bool $is_api_v1_block_enabled
 * @property int $api_v1_block_max_errors
 * @property int $api_v1_block_duration_seconds
 * @property bool $is_observability_traces_enabled
 * @property int $observability_trace_retention_limit
 * @property int $observability_slow_query_ms
 * @property bool $is_observability_metrics_snapshot_enabled
 * @property int $observability_metrics_snapshot_interval_seconds
 * @property bool $is_login_portal_enabled
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'is_log_enabled',
    'is_cache_enabled',
    'cache_ttl_seconds',
    'is_api_v1_schema_enabled',
    'is_api_v1_log_enabled',
    'is_api_v1_cache_enabled',
    'api_v1_cache_ttl_seconds',
    'is_api_v1_block_enabled',
    'api_v1_block_max_errors',
    'api_v1_block_duration_seconds',
    'is_observability_traces_enabled',
    'observability_trace_retention_limit',
    'observability_slow_query_ms',
    'is_observability_metrics_snapshot_enabled',
    'observability_metrics_snapshot_interval_seconds',
    'is_login_portal_enabled',
])]
class GlobalSetting extends Model
{
    public const CACHE_KEY = 'global_settings.current';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_log_enabled' => 'boolean',
            'is_cache_enabled' => 'boolean',
            'cache_ttl_seconds' => 'integer',
            'is_api_v1_schema_enabled' => 'boolean',
            'is_api_v1_log_enabled' => 'boolean',
            'is_api_v1_cache_enabled' => 'boolean',
            'api_v1_cache_ttl_seconds' => 'integer',
            'is_api_v1_block_enabled' => 'boolean',
            'api_v1_block_max_errors' => 'integer',
            'api_v1_block_duration_seconds' => 'integer',
            'is_observability_traces_enabled' => 'boolean',
            'observability_trace_retention_limit' => 'integer',
            'observability_slow_query_ms' => 'integer',
            'is_observability_metrics_snapshot_enabled' => 'boolean',
            'observability_metrics_snapshot_interval_seconds' => 'integer',
            'is_login_portal_enabled' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saved(function (): void {
            Cache::forget(self::CACHE_KEY);
        });

        static::deleted(function (): void {
            Cache::forget(self::CACHE_KEY);
        });
    }

    /**
     * Get the singleton global settings record, creating defaults if none exists.
     */
    public static function current(): self
    {
        $cached = Cache::get(self::CACHE_KEY);

        if (
            is_array($cached)
            && isset($cached['id'])
            && array_key_exists('cache_ttl_seconds', $cached)
            && array_key_exists('is_api_v1_cache_enabled', $cached)
            && array_key_exists('api_v1_cache_ttl_seconds', $cached)
            && array_key_exists('api_v1_block_duration_seconds', $cached)
            && array_key_exists('is_observability_traces_enabled', $cached)
            && array_key_exists('observability_metrics_snapshot_interval_seconds', $cached)
            && array_key_exists('is_login_portal_enabled', $cached)
        ) {
            return (new self)->newFromBuilder($cached);
        }

        if ($cached !== null) {
            Cache::forget(self::CACHE_KEY);
        }

        $setting = self::query()->firstOrCreate([], [
            'is_log_enabled' => true,
            'is_cache_enabled' => true,
            'cache_ttl_seconds' => 600,
            'is_api_v1_schema_enabled' => true,
            'is_api_v1_log_enabled' => true,
            'is_api_v1_cache_enabled' => true,
            'api_v1_cache_ttl_seconds' => 600,
            'is_api_v1_block_enabled' => true,
            'api_v1_block_max_errors' => 1,
            'api_v1_block_duration_seconds' => 300,
            'is_observability_traces_enabled' => true,
            'observability_trace_retention_limit' => 2500,
            'observability_slow_query_ms' => 100,
            'is_observability_metrics_snapshot_enabled' => true,
            'observability_metrics_snapshot_interval_seconds' => 60,
            'is_login_portal_enabled' => true,
        ]);

        Cache::forever(self::CACHE_KEY, $setting->getAttributes());

        return $setting;
    }
}
