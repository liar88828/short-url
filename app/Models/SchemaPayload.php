<?php

namespace App\Models;

use Database\Factories\SchemaPayloadFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $item_short_id
 * @property string $sub_path
 * @property string $http_method
 * @property array<mixed>|null $response_schema
 * @property array<mixed>|null $mock_response
 * @property array<mixed>|null $mock_faker
 * @property int $mock_status_code
 * @property bool $is_mock_enabled
 * @property bool $use_faker
 * @property bool $is_cache
 * @property int|null $validated_by
 * @property Carbon|null $validated_at
 * @property string|null $label
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read ItemShort $itemShort
 * @property-read User|null $validator
 * @property-read FakerDefinition|null $fakerDefinition
 * @property-read Collection<int, FakerDefinition> $fakerDefinitions
 * @property-read Collection<int, UrlAccessLog> $accessLogs
 */
#[Fillable([
    'item_short_id',
    'sub_path',
    'http_method',
    'response_schema',
    'mock_response',
    'mock_faker',
    'mock_status_code',
    'is_mock_enabled',
    'use_faker',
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
     * The accessors to append to the model's array form.
     *
     * @var list<string>
     */
    protected $appends = [
        'faker_definition_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'response_schema' => 'array',
            'mock_response' => 'array',
            'mock_faker' => 'array',
            'is_mock_enabled' => 'boolean',
            'use_faker' => 'boolean',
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
     * The primary faker definition associated with this schema.
     *
     * @return HasOne<FakerDefinition, $this>
     */
    public function fakerDefinition(): HasOne
    {
        return $this->hasOne(FakerDefinition::class)->latestOfMany();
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

    /**
     * All faker definitions associated with this schema.
     *
     * @return HasMany<FakerDefinition, $this>
     */
    public function fakerDefinitions(): HasMany
    {
        return $this->hasMany(FakerDefinition::class);
    }

    /**
     * Whether this schema has been validated and the mock is ready to serve.
     */
    public function isMockReady(): bool
    {
        return $this->is_mock_enabled
            && $this->mock_response !== null
            && $this->validated_at !== null;
    }

    /**
     * Get the associated FakerDefinition ID.
     */
    public function getFakerDefinitionIdAttribute(): ?int
    {
        if ($this->relationLoaded('fakerDefinition')) {
            return $this->fakerDefinition?->id;
        }

        return $this->fakerDefinition()->value('id');
    }
}
