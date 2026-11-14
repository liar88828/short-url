<?php

namespace App\Models;

use Database\Factories\SchemaPayloadFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $item_short_id
 * @property string $sub_path
 * @property string $http_method
 * @property array<mixed>|null $response_schema
 * @property bool $is_cache
 * @property int|null $validated_by
 * @property Carbon|null $validated_at
 * @property string|null $label
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read ItemShort $itemShort
 * @property-read User|null $validator
 * @property-read Collection<int, UrlAccessLog> $accessLogs
 */
#[Fillable([
    'item_short_id',
    'sub_path',
    'http_method',
    'response_schema',
    'is_cache',
    'validated_by',
    'validated_at',
    'label',
    'notes',
])]
class SchemaPayload extends Model
{
    /** @use HasFactory<SchemaPayloadFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'response_schema' => 'array',
            'is_cache' => 'boolean',
            'validated_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<ItemShort, $this>
     */
    public function itemShort(): BelongsTo
    {
        return $this->belongsTo(ItemShort::class);
    }

    /**
     * The admin user who validated and approved this schema.
     *
     * @return BelongsTo<User, $this>
     */
    public function validator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'validated_by');
    }

    /**
     * All access log entries that were matched against this schema.
     *
     * @return HasMany<UrlAccessLog, $this>
     */
    public function accessLogs(): HasMany
    {
        return $this->hasMany(UrlAccessLog::class);
    }
}
