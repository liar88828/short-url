<?php

namespace App\Models;

use Database\Factories\ItemShortFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $master_url_id
 * @property string $short_name
 * @property string $short_url
 * @property string $short_token
 * @property array<string>|null $allow_method
 * @property array<string>|null $allow_endpoints
 * @property Carbon|null $expired_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read \App\Models\MasterUrl $masterUrl
 * @property-read \Illuminate\Database\Eloquent\Collection<int, \App\Models\UrlAccessLog> $urlAccessLogs
 * @property-read \Illuminate\Database\Eloquent\Collection<int, \App\Models\SchemaPayload> $schemaPayloads
 */
#[Fillable(['master_url_id', 'short_name', 'short_url', 'short_token', 'allow_method', 'allow_endpoints', 'expired_at'])]
#[Hidden(['short_token'])]
class ItemShort extends Model
{
    /** @use HasFactory<ItemShortFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'allow_method' => 'array',
            'allow_endpoints' => 'array',
            'expired_at' => 'datetime',
        ];
    }

    /**
     * Get the master URL that owns this item.
     *
     * @return BelongsTo<MasterUrl, $this>
     */
    public function masterUrl(): BelongsTo
    {
        return $this->belongsTo(MasterUrl::class);
    }

    /**
     * Get the access logs for this short URL item.
     *
     * @return HasMany<UrlAccessLog, $this>
     */
    public function urlAccessLogs(): HasMany
    {
        return $this->hasMany(UrlAccessLog::class);
    }

    /**
     * Get the schema payloads for this short URL item.
     *
     * @return HasMany<SchemaPayload, $this>
     */
    public function schemaPayloads(): HasMany
    {
        return $this->hasMany(SchemaPayload::class);
    }

    /**
     * Get the faker definitions for this short URL item.
     *
     * @return HasMany<FakerDefinition, $this>
     */
    public function fakerDefinitions(): HasMany
    {
        return $this->hasMany(FakerDefinition::class);
    }

    /**
     * Check if a specific HTTP method is permitted for this short URL.
     */
    public function isMethodAllowed(string $method): bool
    {
        if (empty($this->allow_method)) {
            return true;
        }

        return in_array(strtoupper($method), array_map('strtoupper', $this->allow_method), true);
    }

    /**
     * Check if a specific sub-path / endpoint is permitted for this short URL.
     */
    public function isEndpointAllowed(?string $subPath): bool
    {
        if (empty($this->allow_endpoints)) {
            return true;
        }

        $cleanPath = trim((string) $subPath, '/');
        $checkPath = $cleanPath === '' ? '/' : $cleanPath;

        foreach ($this->allow_endpoints as $pattern) {
            $pattern = trim((string) $pattern);
            if ($pattern === '' || $pattern === '/') {
                if ($checkPath === '/' || $cleanPath === '') {
                    return true;
                }
                continue;
            }

            $cleanPattern = trim($pattern, '/');

            if ($cleanPattern === '*' || $pattern === '*') {
                return true;
            }

            if (\Illuminate\Support\Str::is($cleanPattern, $cleanPath) || \Illuminate\Support\Str::is($cleanPattern, $checkPath)) {
                return true;
            }

            if (strcasecmp($cleanPattern, $cleanPath) === 0) {
                return true;
            }
        }

        return false;
    }

    /**
     * Scope to only include non-expired short URLs.
     *
     * @param  Builder<ItemShort>  $query
     * @return Builder<ItemShort>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where(function (Builder $q) {
            $q->whereNull('expired_at')
                ->orWhere('expired_at', '>', now());
        });
    }

    public function isExpired(): bool
    {
        return $this->expired_at !== null && $this->expired_at->isPast();
    }
}
