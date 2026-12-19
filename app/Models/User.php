<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Laravel\Passport\Contracts\OAuthenticatable;
use Laravel\Passport\HasApiTokens;

/**
 * @property int $id
 * @property string|null $uuid
 * @property string|null $firebase_uid
 * @property Carbon|null $firebase_linked_at
 * @property string $name
 * @property string|null $first_name
 * @property string|null $last_name
 * @property string|null $username
 * @property string $email
 * @property string|null $work_email
 * @property string|null $mobile_phone
 * @property Carbon|null $birthdate
 * @property string|null $image_url
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property bool $is_locked
 * @property bool $require_password_change
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'uuid',
    'firebase_uid',
    'firebase_linked_at',
    'name',
    'first_name',
    'last_name',
    'username',
    'email',
    'work_email',
    'mobile_phone',
    'birthdate',
    'image_url',
    'password',
    'is_locked',
    'require_password_change',
])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements OAuthenticatable, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    protected static function booted(): void
    {
        static::creating(function (User $user): void {
            if ($user->uuid === null || $user->uuid === '') {
                $user->uuid = Str::uuid7()->toString();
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
            'birthdate' => 'date',
            'email_verified_at' => 'datetime',
            'firebase_linked_at' => 'datetime',
            'password' => 'hashed',
            'is_locked' => 'bool',
            'require_password_change' => 'bool',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    /**
     * Get the roles assigned to the user.
     *
     * @return BelongsToMany<Role, $this>
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class)->withTimestamps();
    }

    /**
     * Get the groups assigned to the user.
     *
     * @return BelongsToMany<Group, $this>
     */
    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(Group::class)
            ->withPivot('uuid')
            ->withTimestamps();
    }

    /**
     * Get the SSO application registrations for this user.
     *
     * @return HasMany<SsoUserRegistration, $this>
     */
    public function registrations(): HasMany
    {
        return $this->hasMany(SsoUserRegistration::class);
    }

    /**
     * Get the SSO login logs for this user.
     *
     * @return HasMany<SsoLoginLog, $this>
     */
    public function loginLogs(): HasMany
    {
        return $this->hasMany(SsoLoginLog::class);
    }

    /**
     * Get the user's favorited SSO applications.
     *
     * @return BelongsToMany<OAuthClient, $this>
     */
    public function favoriteApps(): BelongsToMany
    {
        return $this->belongsToMany(OAuthClient::class, 'sso_favorite_apps', 'user_id', 'oauth_client_id')
            ->withTimestamps();
    }

    /**
     * Get the QR login sessions approved by this user.
     *
     * @return HasMany<QrLoginSession, $this>
     */
    public function qrLoginSessions(): HasMany
    {
        return $this->hasMany(QrLoginSession::class);
    }
}
