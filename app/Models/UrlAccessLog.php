<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $item_short_id
 * @property string $short_url
 * @property string|null $sub_path
 * @property string $http_method
 * @property string|null $target_url
 * @property string $request_path
 * @property string|null $query_string
 * @property string|null $ip_address
 * @property string|null $user_agent
 * @property int|null $response_status
 * @property string|null $response_payload
 * @property string|null $failure_reason
 * @property int|null $duration_ms
 * @property int|null $schema_payload_id
 * @property Carbon $accessed_at
 * @property-read \App\Models\ItemShort|null $itemShort
 * @property-read \App\Models\SchemaPayload|null $schemaPayload
 */
#[Fillable([
    'item_short_id',
    'short_url',
    'sub_path',
    'http_method',
    'target_url',
    'request_path',
    'query_string',
    'ip_address',
    'user_agent',
    'response_status',
    'response_payload',
    'failure_reason',
    'duration_ms',
    'schema_payload_id',
    'accessed_at',
])]
class UrlAccessLog extends Model
{
    /** Disable automatic created_at / updated_at — we use accessed_at only. */
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'item_short_id' => 'integer',
            'response_status' => 'integer',
            'duration_ms' => 'integer',
            'schema_payload_id' => 'integer',
            'accessed_at' => 'datetime',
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
     * The schema payload that was matched for this log entry (if any).
     *
     * @return BelongsTo<SchemaPayload, $this>
     */
    public function schemaPayload(): BelongsTo
    {
        return $this->belongsTo(SchemaPayload::class);
    }
}
