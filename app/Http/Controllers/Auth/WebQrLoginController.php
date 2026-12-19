<?php

declare(strict_types=1);

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\QrLoginSession;
use App\Support\NetworkInfo;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class WebQrLoginController extends Controller
{
    private const MAX_GENERATE_ATTEMPTS = 5;

    private const GENERATE_DECAY_SECONDS = 300;

    public function create(Request $request): JsonResponse
    {
        $rateLimitKey = $this->generateRateLimitKey($request);

        if (RateLimiter::tooManyAttempts($rateLimitKey, self::MAX_GENERATE_ATTEMPTS)) {
            $retryAfter = max(1, RateLimiter::availableIn($rateLimitKey));

            return response()->json([
                'message' => 'Too many QR generation attempts. Please wait before trying again.',
                'retry_after' => $retryAfter,
                'remaining' => 0,
                'max_attempts' => self::MAX_GENERATE_ATTEMPTS,
            ], Response::HTTP_TOO_MANY_REQUESTS);
        }

        RateLimiter::hit($rateLimitKey, self::GENERATE_DECAY_SECONDS);

        $ttlSeconds = max(30, (int) config('services.firebase.qr_ttl_seconds', 180));
        $token = Str::random(48);
        $userAgent = (string) ($request->userAgent() ?? '');

        $session = QrLoginSession::query()->create([
            'token' => $token,
            'status' => QrLoginSession::STATUS_PENDING,
            'web_ip' => $request->ip(),
            'web_user_agent' => $userAgent !== '' ? $userAgent : null,
            'web_browser' => $this->describeBrowser($userAgent),
            'expires_at' => now()->addSeconds($ttlSeconds),
        ]);

        $network = NetworkInfo::resolve($request);

        return response()->json([
            'token' => $session->token,
            'qr_svg' => $this->renderQrSvg($session->token),
            'expires_at' => $session->expires_at->toIso8601String(),
            'ttl_seconds' => $ttlSeconds,
            'remaining' => RateLimiter::remaining($rateLimitKey, self::MAX_GENERATE_ATTEMPTS),
            'max_attempts' => self::MAX_GENERATE_ATTEMPTS,
            'api_url' => $network['api_url'],
            'server_ip' => $network['server_ip'],
        ]);
    }

    private function generateRateLimitKey(Request $request): string
    {
        return 'qr-login-generate:'.($request->ip() ?: 'unknown');
    }

    public function status(Request $request, string $token): JsonResponse
    {
        $session = QrLoginSession::query()->with('user')->where('token', $token)->first();

        if ($session === null) {
            return response()->json(['status' => 'invalid'], Response::HTTP_NOT_FOUND);
        }

        if ($session->status === QrLoginSession::STATUS_CONSUMED) {
            return response()->json(['status' => QrLoginSession::STATUS_CONSUMED]);
        }

        if ($session->isExpired()) {
            if (in_array($session->status, [QrLoginSession::STATUS_PENDING, QrLoginSession::STATUS_SCANNED], true)) {
                $session->forceFill(['status' => QrLoginSession::STATUS_EXPIRED])->save();
            }

            return response()->json(['status' => QrLoginSession::STATUS_EXPIRED]);
        }

        if ($session->status === QrLoginSession::STATUS_APPROVED && $session->user !== null) {
            if ($session->user->is_locked) {
                $session->forceFill(['status' => QrLoginSession::STATUS_EXPIRED])->save();

                return response()->json(['status' => QrLoginSession::STATUS_EXPIRED]);
            }

            $session->forceFill([
                'status' => QrLoginSession::STATUS_CONSUMED,
                'consumed_at' => now(),
            ])->save();

            Auth::login($session->user);
            $request->session()->regenerate();

            return response()->json([
                'status' => QrLoginSession::STATUS_APPROVED,
                'redirect' => route('dashboard', absolute: false),
            ]);
        }

        return response()->json([
            'status' => $session->status,
        ]);
    }

    private function renderQrSvg(string $payload): string
    {
        $renderer = new ImageRenderer(
            new RendererStyle(220, 1),
            new SvgImageBackEnd,
        );

        return (new Writer($renderer))->writeString($payload);
    }

    private function describeBrowser(string $userAgent): string
    {
        if ($userAgent === '') {
            return 'Unknown Browser';
        }

        $browser = match (true) {
            str_contains($userAgent, 'Edg/') => 'Edge',
            str_contains($userAgent, 'OPR/') || str_contains($userAgent, 'Opera') => 'Opera',
            str_contains($userAgent, 'Chrome/') => 'Chrome',
            str_contains($userAgent, 'Firefox/') => 'Firefox',
            str_contains($userAgent, 'Safari/') => 'Safari',
            default => 'Web Browser',
        };

        $os = match (true) {
            str_contains($userAgent, 'Windows') => 'Windows',
            str_contains($userAgent, 'Macintosh') || str_contains($userAgent, 'Mac OS') => 'macOS',
            str_contains($userAgent, 'Android') => 'Android',
            str_contains($userAgent, 'iPhone') || str_contains($userAgent, 'iPad') => 'iOS',
            str_contains($userAgent, 'Linux') => 'Linux',
            default => 'Unknown OS',
        };

        return "{$browser} on {$os}";
    }
}
