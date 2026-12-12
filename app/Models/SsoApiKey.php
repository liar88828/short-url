<?php

namespace App\Models;

use Database\Factories\SsoApiKeyFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $uuid
 * @property string $name
 * @property string $key_hash
 * @property string $encrypted_key
 * @property string $key_last_chars
 * @property string|null $provider
 * @property int $rate_limit
 * @property array<int, string> $allowed_ips
 * @property array<int, string> $permissions
 * @property Carbon|null $last_used_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'uuid',
    'name',
    'key_hash',
    'encrypted_key',
    'key_last_chars',
    'provider',
    'rate_limit',
    'allowed_ips',
    'permissions',
    'last_used_at',
])]
#[Hidden(['key_hash', 'encrypted_key'])]
class SsoApiKey extends Model
{
    /** @use HasFactory<SsoApiKeyFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::creating(function (SsoApiKey $apiKey): void {
            if (! isset($apiKey->uuid) || $apiKey->uuid === '') {
                $apiKey->uuid = Str::uuid7()->toString();
            }
        });
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'encrypted_key' => 'encrypted',
            'rate_limit' => 'integer',
            'allowed_ips' => 'array',
            'permissions' => 'array',
            'last_used_at' => 'datetime',
        ];
    }

    /**
     * Generate a new 64-character alphanumeric API key string.
     */
    public static function generatePlainKey(): string
    {
        return Str::random(64);
    }

    /**
     * Compute the SHA-256 hash used to look up an API key.
     */
    public static function hashKey(string $plainKey): string
    {
        return hash('sha256', $plainKey);
    }

    /**
     * Return the masked display form (e.g. "...CBOFMof1pp").
     */
    public function maskedKey(): string
    {
        return '...'.$this->key_last_chars;
    }
}
