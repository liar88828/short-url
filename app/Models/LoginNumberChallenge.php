<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $token
 * @property int $user_id
 * @property string|null $device_id
 * @property int $target_number
 * @property array<int, int> $options
 * @property string $status
 * @property bool $remember
 * @property string|null $web_ip
 * @property string|null $web_browser
 * @property Carbon|null $approved_at
 * @property Carbon|null $consumed_at
 * @property Carbon $expires_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 */
#[Fillable([
    'token',
    'user_id',
    'device_id',
    'target_number',
    'options',
    'status',
    'remember',
    'web_ip',
    'web_browser',
    'approved_at',
    'consumed_at',
    'expires_at',
])]
class LoginNumberChallenge extends Model
{
    public const string STATUS_PENDING = 'pending';

    public const string STATUS_APPROVED = 'approved';

    public const string STATUS_REJECTED = 'rejected';

    public const string STATUS_CONSUMED = 'consumed';

    public const string STATUS_EXPIRED = 'expired';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'options' => 'array',
            'target_number' => 'integer',
            'remember' => 'boolean',
            'approved_at' => 'datetime',
            'consumed_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isExpired(): bool
    {
        return $this->expires_at->isPast();
    }
}
