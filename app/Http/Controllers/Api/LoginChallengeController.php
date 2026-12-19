<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LoginNumberChallenge;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LoginChallengeController extends Controller
{
    public function storeFcmToken(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fcm_token' => ['required', 'string', 'max:512'],
        ]);

        $user = $request->user();
        if ($user === null) {
            return response()->json(['message' => 'Unauthorized.'], Response::HTTP_UNAUTHORIZED);
        }

        $user->forceFill(['fcm_token' => $validated['fcm_token']])->save();

        return response()->json(['saved' => true]);
    }

    public function pending(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user === null) {
            return response()->json(['message' => 'Unauthorized.'], Response::HTTP_UNAUTHORIZED);
        }

        $challenge = LoginNumberChallenge::query()
            ->where('user_id', $user->id)
            ->where('status', LoginNumberChallenge::STATUS_PENDING)
            ->where('expires_at', '>', now())
            ->latest('id')
            ->first();

        if ($challenge === null) {
            return response()->json(['challenge' => null]);
        }

        return response()->json([
            'challenge' => [
                'token' => $challenge->token,
                'options' => $challenge->options,
                'browser' => $challenge->web_browser ?? 'Web Browser',
                'ip' => $challenge->web_ip ?? '-',
                'expires_at' => $challenge->expires_at->toIso8601String(),
            ],
        ]);
    }

    public function respond(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'max:80'],
            'number' => ['nullable', 'integer'],
            'deny' => ['nullable', 'boolean'],
        ]);

        $user = $request->user();
        $deviceId = trim((string) $request->header('X-Device-Id', ''));
        if ($user === null || $deviceId === '') {
            return response()->json(['message' => 'Unauthorized.'], Response::HTTP_UNAUTHORIZED);
        }

        $challenge = LoginNumberChallenge::query()
            ->where('token', $validated['token'])
            ->where('user_id', $user->id)
            ->first();

        if ($challenge === null || $challenge->isExpired() || $challenge->status !== LoginNumberChallenge::STATUS_PENDING) {
            return response()->json(['message' => 'Challenge expired or invalid.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $deny = (bool) ($validated['deny'] ?? false);
        $selectedNumber = isset($validated['number']) ? (int) $validated['number'] : null;

        if ($deny || $selectedNumber !== $challenge->target_number) {
            $challenge->forceFill([
                'status' => LoginNumberChallenge::STATUS_REJECTED,
                'device_id' => $deviceId,
            ])->save();

            return response()->json([
                'approved' => false,
                'status' => LoginNumberChallenge::STATUS_REJECTED,
            ]);
        }

        $challenge->forceFill([
            'status' => LoginNumberChallenge::STATUS_APPROVED,
            'device_id' => $deviceId,
            'approved_at' => now(),
        ])->save();

        return response()->json([
            'approved' => true,
            'status' => LoginNumberChallenge::STATUS_APPROVED,
        ]);
    }
}
