<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $request_trace_id
 * @property string $span_id
 * @property string|null $parent_span_id
 * @property string $component
 * @property string $operation
 * @property string $status
 * @property float $start_offset_ms
 * @property float $duration_ms
 * @property array<string, mixed>|null $metadata
 */
#[Fillable([
    'request_trace_id',
    'span_id',
    'parent_span_id',
    'component',
    'operation',
    'status',
    'start_offset_ms',
    'duration_ms',
    'metadata',
])]
class TraceSpan extends Model
{
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_offset_ms' => 'float',
            'duration_ms' => 'float',
            'metadata' => 'array',
        ];
    }

    /**
     * @return BelongsTo<RequestTrace, $this>
     */
    public function trace(): BelongsTo
    {
        return $this->belongsTo(RequestTrace::class, 'request_trace_id');
    }
}
