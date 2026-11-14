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
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'is_log_enabled',
    'is_cache_enabled',
    'cache_ttl_seconds',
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

        if (is_array($cached) && isset($cached['id']) && array_key_exists('cache_ttl_seconds', $cached)) {
            return (new self)->newFromBuilder($cached);
        }

        if ($cached !== null) {
            Cache::forget(self::CACHE_KEY);
        }

        $setting = self::query()->firstOrCreate([], [
            'is_log_enabled' => true,
            'is_cache_enabled' => true,
            'cache_ttl_seconds' => 600,
        ]);

        Cache::forever(self::CACHE_KEY, $setting->getAttributes());

        return $setting;
    }
}
