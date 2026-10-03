<?php

namespace App\Models;

use Database\Factories\UrlAccessLogFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $short_url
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
 * @property-read SchemaPayload|null $schemaPayload
 * @property-read ItemShort|null $itemShort
 * @property-read string|null $sub_path
 * @property-read string $http_method
 */
#[Fillable([
    'short_url',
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
    /** @use HasFactory<UrlAccessLogFactory> */
    use HasFactory;

    /** Disable automatic created_at / updated_at — we use accessed_at only. */
    public $timestamps = false;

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
            'response_status' => 'integer',
            'duration_ms' => 'integer',
            'schema_payload_id' => 'integer',
            'accessed_at' => 'datetime',
        ];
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

    /**
     * Get the sub_path via schemaPayload.
     */
    public function getSubPathAttribute(): ?string
    {
        return $this->schemaPayload?->sub_path;
    }

    /**
     * Get the http_method via schemaPayload.
     */
    public function getHttpMethodAttribute(): string
    {
        return $this->schemaPayload?->http_method ?? 'GET';
    }

    /**
     * Get the itemShort via schemaPayload.
     */
    public function getItemShortAttribute(): ?ItemShort
    {
        return $this->schemaPayload?->itemShort;
    }
}
