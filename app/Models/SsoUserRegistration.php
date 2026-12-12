<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $uuid
 * @property int $user_id
 * @property string $oauth_client_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['uuid', 'user_id', 'oauth_client_id'])]
class SsoUserRegistration extends Model
{
    protected static function booted(): void
    {
        static::creating(function (SsoUserRegistration $registration): void {
            if (! isset($registration->uuid) || $registration->uuid === '') {
                $registration->uuid = Str::uuid7()->toString();
            }
        });
    }

    /**
     * Get the registered user.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the SSO application for this registration.
     *
     * @return BelongsTo<OAuthClient, $this>
     */
    public function oauthClient(): BelongsTo
    {
        return $this->belongsTo(OAuthClient::class, 'oauth_client_id');
    }
}
