<?php

namespace App\Models;

use Database\Factories\SsoLoginLogFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string|null $oauth_client_id
 * @property string|null $application_name
 * @property int|null $user_id
 * @property string|null $token_id
 * @property string|null $ip_address
 * @property string $status
 * @property string|null $user_agent
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['oauth_client_id', 'application_name', 'user_id', 'token_id', 'ip_address', 'status', 'user_agent', 'created_at'])]
class SsoLoginLog extends Model
{
    /** @use HasFactory<SsoLoginLogFactory> */
    use HasFactory;

    /**
     * Get the SSO application associated with this login event.
     *
     * @return BelongsTo<OAuthClient, $this>
     */
    public function oauthClient(): BelongsTo
    {
        return $this->belongsTo(OAuthClient::class, 'oauth_client_id');
    }

    /**
     * Get the user who logged in.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
