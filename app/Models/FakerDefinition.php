<?php

namespace App\Models;

use Database\Factories\FakerDefinitionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $schema_payload_id
 * @property string|null $label
 * @property array<array{key: string, faker_method: string}> $faker_fields
 * @property string|null $php_code
 * @property array<mixed>|null $sample_output
 * @property int $item_count
 * @property bool $is_array
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read SchemaPayload|null $schemaPayload
 * @property-read ItemShort|null $itemShort
 * @property-read string|null $sub_path
 * @property-read string $http_method
 */
#[Fillable([
    'schema_payload_id',
    'label',
    'faker_fields',
    'target_arrays',
    'php_code',
    'sample_output',
    'item_count',
    'is_array',
])]
class FakerDefinition extends Model
{
    /** @use HasFactory<FakerDefinitionFactory> */
    use HasFactory;

    /**
     * The accessors to append to the model's array form.
     *
     * @var list<string>
     */
    protected $appends = [
        'sub_path',
        'http_method',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'schema_payload_id' => 'integer',
            'faker_fields' => 'array',
            'target_arrays' => 'array',
            'sample_output' => 'array',
            'item_count' => 'integer',
            'is_array' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<SchemaPayload, $this>
     */
    public function schemaPayload(): BelongsTo
    {
        return $this->belongsTo(SchemaPayload::class);
    }

    /**
     * Get the itemShort via schemaPayload.
     */
    public function getItemShortAttribute(): ?ItemShort
    {
        return $this->schemaPayload?->itemShort;
    }

    /**
     * Get sub_path via schemaPayload.
     */
    public function getSubPathAttribute(): ?string
    {
        return $this->schemaPayload?->sub_path;
    }

    /**
     * Get http_method via schemaPayload.
     */
    public function getHttpMethodAttribute(): string
    {
        return $this->schemaPayload?->http_method ?? 'GET';
    }
}
