<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property float|null $cpu_percent
 * @property float $memory_used_mb
 * @property float|null $memory_total_mb
 * @property float $php_memory_peak_mb
 * @property float $disk_used_percent
 * @property float $db_size_mb
 * @property float $requests_per_min
 * @property float $avg_latency_ms
 * @property float $error_rate_percent
 * @property Carbon $recorded_at
 */
#[Fillable([
    'cpu_percent',
    'memory_used_mb',
    'memory_total_mb',
    'php_memory_peak_mb',
    'disk_used_percent',
    'db_size_mb',
    'requests_per_min',
    'avg_latency_ms',
    'error_rate_percent',
    'recorded_at',
])]
class SystemMetricSnapshot extends Model
{
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'cpu_percent' => 'float',
            'memory_used_mb' => 'float',
            'memory_total_mb' => 'float',
            'php_memory_peak_mb' => 'float',
            'disk_used_percent' => 'float',
            'db_size_mb' => 'float',
            'requests_per_min' => 'float',
            'avg_latency_ms' => 'float',
            'error_rate_percent' => 'float',
            'recorded_at' => 'datetime',
        ];
    }
}
