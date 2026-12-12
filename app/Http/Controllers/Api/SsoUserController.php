<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Oidc\UserClaims;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Passport\AccessToken;
use Laravel\Passport\Token;

class SsoUserController extends Controller
{
    /**
     * Return the authenticated SSO user profile and authorized claims.
     */
    public function show(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $payload = [
            'id' => $user->id,
            'name' => $user->name,
            'first_name' => $user->first_name,
            'last_name' => $user->last_name,
            'username' => $user->username,
            'email' => $user->email,
            'work_email' => $user->work_email,
            'mobile_phone' => $user->mobile_phone,
            'birthdate' => $user->birthdate?->toDateString(),
            'image_url' => $user->image_url,
            'email_verified_at' => $user->email_verified_at?->toIso8601String(),
        ];

        if ($user->tokenCan('roles')) {
            $token = $user->currentAccessToken();
            $clientId = null;

            if ($token instanceof AccessToken) {
                $rawClientId = $token->oauth_client_id;
                $clientId = $rawClientId !== '' ? $rawClientId : null;
            } elseif ($token instanceof Token) {
                $clientId = $token->client_id !== '' ? $token->client_id : null;
            }

            $payload['roles'] = UserClaims::roles($user, $clientId);
        }

        if ($user->tokenCan('groups')) {
            $payload['groups'] = UserClaims::groups($user);
        }

        return response()->json($payload);
    }
}
