<?php

namespace App\Models;

use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;
use Laravel\Passport\Client as PassportClient;
use Laravel\Passport\Scope;

/**
 * @property string|null $description
 * @property string|null $encrypted_secret
 * @property bool $require_client_auth
 * @property bool $skip_authorization
 * @property bool $require_registration
 * @property string|null $origin_url
 * @property array<int, array{url: string, redirect_url: string, active: bool}>|null $secondary_urls
 * @property string|null $logout_url
 * @property string|null $redirect_path
 * @property string|null $logo_path
 */
class OAuthClient extends PassportClient
{
    /**
     * The attributes excluded from the model's JSON form.
     *
     * @var list<string>
     */
    protected $hidden = [
        'secret',
        'encrypted_secret',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            ...parent::casts(),
            'encrypted_secret' => 'encrypted',
            'require_client_auth' => 'bool',
            'skip_authorization' => 'bool',
            'require_registration' => 'bool',
            'secondary_urls' => 'array',
        ];
    }

    /**
     * Get the roles belonging to this SSO application.
     *
     * @return HasMany<Role, $this>
     */
    public function roles(): HasMany
    {
        return $this->hasMany(Role::class, 'oauth_client_id');
    }

    /**
     * Get the recorded SSO login events for this application.
     *
     * @return HasMany<SsoLoginLog, $this>
     */
    public function loginLogs(): HasMany
    {
        return $this->hasMany(SsoLoginLog::class, 'oauth_client_id');
    }

    /**
     * Get the public URL for the uploaded application logo, if any.
     */
    public function logoUrl(): ?string
    {
        if (! is_string($this->logo_path) || $this->logo_path === '') {
            return null;
        }

        return Storage::disk('public')->url($this->logo_path);
    }

    /**
     * Determine if the client requires client-secret authentication.
     */
    public function confidential(): bool
    {
        return (bool) $this->require_client_auth && parent::confidential();
    }

    /**
     * Determine if the client should skip the authorization prompt.
     *
     * @param  array<int, Scope>  $scopes
     */
    public function skipsAuthorization(Authenticatable $user, array $scopes): bool
    {
        return (bool) $this->skip_authorization;
    }
}
