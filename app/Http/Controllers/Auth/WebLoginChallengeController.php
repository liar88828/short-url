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
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class WebLoginChallengeController extends Controller
{
    private const MAX_RESEND_ATTEMPTS = 5;

    private const RESEND_DECAY_SECONDS = 300;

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

        return $this->issueChallenge($request, $user, (bool) ($validated['remember'] ?? false));
    }

    public function resend(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'max:80'],
        ]);

        $rateLimitKey = 'login-challenge-resend:'.($request->ip() ?: 'unknown');

        if (RateLimiter::tooManyAttempts($rateLimitKey, self::MAX_RESEND_ATTEMPTS)) {
            $retryAfter = max(1, RateLimiter::availableIn($rateLimitKey));

            return response()->json([
                'message' => 'Too many reload attempts. Please wait 5 minutes before trying again.',
                'retry_after' => $retryAfter,
                'remaining' => 0,
                'max_attempts' => self::MAX_RESEND_ATTEMPTS,
            ], Response::HTTP_TOO_MANY_REQUESTS);
        }

        $previous = LoginNumberChallenge::query()
            ->with('user')
            ->where('token', $validated['token'])
            ->first();

        if (
            $previous === null
            || $previous->user === null
            || $previous->user->is_locked
            || in_array($previous->status, [LoginNumberChallenge::STATUS_APPROVED, LoginNumberChallenge::STATUS_CONSUMED], true)
        ) {
            return response()->json([
                'message' => 'Challenge session is no longer valid. Please sign in again.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        RateLimiter::hit($rateLimitKey, self::RESEND_DECAY_SECONDS);

        $previous->forceFill([
            'status' => LoginNumberChallenge::STATUS_EXPIRED,
        ])->save();

        return $this->issueChallenge(
            $request,
            $previous->user,
            (bool) $previous->remember,
            RateLimiter::remaining($rateLimitKey, self::MAX_RESEND_ATTEMPTS),
        );
    }

    private function issueChallenge(Request $request, User $user, bool $remember, ?int $remaining = null): JsonResponse
    {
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
            'remember' => $remember,
            'web_ip' => $request->ip(),
            'web_browser' => $this->describeBrowser($userAgent),
            'expires_at' => now()->addSeconds($ttlSeconds),
        ]);

        $payload = [
            'token' => $challenge->token,
            'number' => $challenge->target_number,
            'expires_at' => $challenge->expires_at->toIso8601String(),
            'ttl_seconds' => $ttlSeconds,
            'max_attempts' => self::MAX_RESEND_ATTEMPTS,
        ];

        if ($remaining !== null) {
            $payload['remaining'] = $remaining;
        }

        return response()->json($payload);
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
