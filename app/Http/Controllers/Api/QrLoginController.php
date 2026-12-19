<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\QrLoginSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\HttpFoundation\Response;

class QrLoginController extends Controller
{
    public function scan(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'max:80'],
        ]);

        $deviceId = trim((string) $request->header('X-Device-Id', ''));
        if ($deviceId === '') {
            return response()->json(['message' => 'Missing X-Device-Id header.'], Response::HTTP_UNAUTHORIZED);
        }

        $session = QrLoginSession::query()->where('token', $validated['token'])->first();

        if ($session === null || $session->isExpired()) {
            return response()->json(['message' => 'QR expired or invalid.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $canScan = $session->status === QrLoginSession::STATUS_PENDING
            || ($session->status === QrLoginSession::STATUS_SCANNED && $session->device_id === $deviceId);

        if (! $canScan) {
            return response()->json(['message' => 'QR code is no longer available.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $session->forceFill([
            'status' => QrLoginSession::STATUS_SCANNED,
            'device_id' => $deviceId,
            'scanned_at' => $session->scanned_at ?? now(),
        ])->save();

        return response()->json([
            'browser' => $session->web_browser ?? 'Web Browser',
            'ip' => $session->web_ip ?? '-',
            'expires_at' => $session->expires_at->toIso8601String(),
        ]);
    }

    public function approve(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'max:80'],
            'password' => ['required', 'string'],
        ]);

        $user = $request->user();
        $deviceId = trim((string) $request->header('X-Device-Id', ''));

        if ($user === null || $deviceId === '') {
            return response()->json(['message' => 'Unauthorized.'], Response::HTTP_UNAUTHORIZED);
        }

        if ($user->is_locked) {
            return response()->json(['message' => 'Account is locked.'], Response::HTTP_FORBIDDEN);
        }

        if (! Hash::check($validated['password'], $user->password)) {
            return response()->json(['message' => 'Invalid password.'], Response::HTTP_UNAUTHORIZED);
        }

        $session = QrLoginSession::query()->where('token', $validated['token'])->first();

        if ($session === null || $session->isExpired()) {
            return response()->json(['message' => 'QR expired or invalid.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $canApprove = $session->status === QrLoginSession::STATUS_PENDING
            || ($session->status === QrLoginSession::STATUS_SCANNED && $session->device_id === $deviceId);

        if (! $canApprove) {
            return response()->json(['message' => 'QR code cannot be approved.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $session->forceFill([
            'status' => QrLoginSession::STATUS_APPROVED,
            'user_id' => $user->id,
            'device_id' => $deviceId,
            'approved_at' => now(),
        ])->save();

        return response()->json([
            'approved' => true,
        ]);
    }
}
