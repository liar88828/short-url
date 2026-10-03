<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $item_short_id
 * @property int|null $schema_payload_id
 * @property string|null $label
 * @property string|null $sub_path
 * @property string $http_method
 * @property array<array{key: string, faker_method: string}> $faker_fields
 * @property string|null $php_code
 * @property array<mixed>|null $sample_output
 * @property int $item_count
 * @property bool $is_array
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read \App\Models\ItemShort $itemShort
 * @property-read \App\Models\SchemaPayload|null $schemaPayload
 */
#[Fillable([
    'item_short_id',
    'schema_payload_id',
    'label',
    'sub_path',
    'http_method',
    'faker_fields',
    'php_code',
    'sample_output',
    'item_count',
    'is_array',
])]
class FakerDefinition extends Model
{
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'item_short_id' => 'integer',
            'schema_payload_id' => 'integer',
            'faker_fields' => 'array',
            'sample_output' => 'array',
            'item_count' => 'integer',
            'is_array' => 'boolean',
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
     * @return BelongsTo<SchemaPayload, $this>
     */
    public function schemaPayload(): BelongsTo
    {
        return $this->belongsTo(SchemaPayload::class);
    }
}
