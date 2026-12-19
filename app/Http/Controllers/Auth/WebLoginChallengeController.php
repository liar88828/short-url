<?php

declare(strict_types=1);

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\LoginNumberChallenge;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class WebLoginChallengeController extends Controller
{
    public function create(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::query()->whereRaw('LOWER(email) = ?', [$email])->first();

        if ($user === null || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        if ($user->is_locked) {
            throw ValidationException::withMessages([
                'email' => ['Your account is locked.'],
            ]);
        }

        $targetNumber = random_int(10, 99);
        $options = [$targetNumber];
        while (count($options) < 6) {
            $candidate = random_int(10, 99);
            if (! in_array($candidate, $options, true)) {
                $options[] = $candidate;
            }
        }
        shuffle($options);

        $ttlSeconds = 120;
        $userAgent = (string) ($request->userAgent() ?? '');

        $challenge = LoginNumberChallenge::query()->create([
            'token' => Str::random(48),
            'user_id' => $user->id,
            'target_number' => $targetNumber,
            'options' => $options,
            'status' => LoginNumberChallenge::STATUS_PENDING,
            'remember' => (bool) ($validated['remember'] ?? false),
            'web_ip' => $request->ip(),
            'web_browser' => $this->describeBrowser($userAgent),
            'expires_at' => now()->addSeconds($ttlSeconds),
        ]);

        return response()->json([
            'token' => $challenge->token,
            'number' => $challenge->target_number,
            'expires_at' => $challenge->expires_at->toIso8601String(),
            'ttl_seconds' => $ttlSeconds,
        ]);
    }

    public function status(Request $request, string $token): JsonResponse
    {
        $challenge = LoginNumberChallenge::query()->with('user')->where('token', $token)->first();

        if ($challenge === null) {
            return response()->json(['status' => 'invalid'], Response::HTTP_NOT_FOUND);
        }

        if ($challenge->status === LoginNumberChallenge::STATUS_CONSUMED) {
            return response()->json(['status' => LoginNumberChallenge::STATUS_CONSUMED]);
        }

        if ($challenge->isExpired()) {
            if ($challenge->status === LoginNumberChallenge::STATUS_PENDING) {
                $challenge->forceFill(['status' => LoginNumberChallenge::STATUS_EXPIRED])->save();
            }

            return response()->json(['status' => LoginNumberChallenge::STATUS_EXPIRED]);
        }

        if ($challenge->status === LoginNumberChallenge::STATUS_APPROVED) {
            if ($challenge->user->is_locked) {
                $challenge->forceFill(['status' => LoginNumberChallenge::STATUS_REJECTED])->save();

                return response()->json(['status' => LoginNumberChallenge::STATUS_REJECTED]);
            }

            $challenge->forceFill([
                'status' => LoginNumberChallenge::STATUS_CONSUMED,
                'consumed_at' => now(),
            ])->save();

            Auth::login($challenge->user, $challenge->remember);
            $request->session()->regenerate();

            return response()->json([
                'status' => LoginNumberChallenge::STATUS_APPROVED,
                'redirect' => route('dashboard', absolute: false),
            ]);
        }

        return response()->json([
            'status' => $challenge->status,
        ]);
    }

    private function describeBrowser(string $userAgent): string
    {
        if ($userAgent === '') {
            return 'Web Browser';
        }

        $browser = match (true) {
            str_contains($userAgent, 'Edg/') => 'Edge',
            str_contains($userAgent, 'Chrome/') => 'Chrome',
            str_contains($userAgent, 'Firefox/') => 'Firefox',
            str_contains($userAgent, 'Safari/') => 'Safari',
            default => 'Browser',
        };

        $os = match (true) {
            str_contains($userAgent, 'Windows') => 'Windows',
            str_contains($userAgent, 'Mac OS') => 'macOS',
            str_contains($userAgent, 'Linux') => 'Linux',
            str_contains($userAgent, 'Android') => 'Android',
            str_contains($userAgent, 'iPhone'), str_contains($userAgent, 'iPad') => 'iOS',
            default => 'Unknown OS',
        };

        return "{$browser} on {$os}";
    }
}
