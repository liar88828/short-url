<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $trace_id
 * @property string $method
 * @property string $path
 * @property string|null $route_name
 * @property string $service_name
 * @property int $status_code
 * @property int $duration_ms
 * @property int $memory_peak_kb
 * @property int $sql_count
 * @property float $sql_duration_ms
 * @property int $http_client_count
 * @property string|null $ip_address
 * @property int|null $user_id
 * @property string|null $user_agent
 * @property bool $is_error
 * @property string|null $error_message
 * @property Carbon $started_at
 */
#[Fillable([
    'trace_id',
    'method',
    'path',
    'route_name',
    'service_name',
    'status_code',
    'duration_ms',
    'memory_peak_kb',
    'sql_count',
    'sql_duration_ms',
    'http_client_count',
    'ip_address',
    'user_id',
    'user_agent',
    'is_error',
    'error_message',
    'started_at',
])]
class RequestTrace extends Model
{
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status_code' => 'integer',
            'duration_ms' => 'integer',
            'memory_peak_kb' => 'integer',
            'sql_count' => 'integer',
            'sql_duration_ms' => 'float',
            'http_client_count' => 'integer',
            'is_error' => 'boolean',
            'started_at' => 'datetime',
        ];
    }

    /**
     * @return HasMany<TraceSpan, $this>
     */
    public function spans(): HasMany
    {
        return $this->hasMany(TraceSpan::class)->orderBy('start_offset_ms');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
