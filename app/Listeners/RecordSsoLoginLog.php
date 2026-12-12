<?php

namespace App\Listeners;

use App\Models\OAuthClient;
use App\Models\SsoLoginLog;
use App\Models\User;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Laravel\Passport\Events\AccessTokenCreated;

class RecordSsoLoginLog
{
    /**
     * Record a successful OAuth2 access token issuance for an SSO application.
     */
    public function handle(AccessTokenCreated $event): void
    {
        $client = OAuthClient::query()->find($event->clientId);

        if ($client === null) {
            return;
        }

        $userId = null;

        if ($event->userId !== null && is_numeric($event->userId)) {
            $candidateId = (int) $event->userId;

            if (User::query()->whereKey($candidateId)->exists()) {
                $userId = $candidateId;
            }
        }

        $request = request();

        SsoLoginLog::query()->create([
            'oauth_client_id' => $event->clientId,
            'application_name' => $client->name,
            'user_id' => $userId,
            'token_id' => $event->tokenId,
            'ip_address' => $request->ip(),
            'status' => 'SUCCESS',
            'user_agent' => $request->userAgent(),
        ]);
    }

    /**
     * Record a web session login event on the SSO provider.
     */
    public function handleWebLogin(Login $event): void
    {
        if ($event->guard !== 'web' || ! $event->user instanceof User) {
            return;
        }

        $request = request();

        SsoLoginLog::query()->create([
            'oauth_client_id' => null,
            'application_name' => 'Single Sign-On',
            'user_id' => $event->user->id,
            'ip_address' => $request->ip(),
            'status' => 'SUCCESS',
            'user_agent' => $request->userAgent(),
        ]);
    }

    /**
     * Record a failed web login attempt.
     */
    public function handleWebFailed(Failed $event): void
    {
        $userId = $event->user instanceof User ? $event->user->id : null;
        $request = request();

        SsoLoginLog::query()->create([
            'oauth_client_id' => null,
            'application_name' => 'Single Sign-On',
            'user_id' => $userId,
            'ip_address' => $request->ip(),
            'status' => 'FAILURE',
            'user_agent' => $request->userAgent(),
        ]);
    }
}
