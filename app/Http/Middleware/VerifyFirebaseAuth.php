<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Services\FirebaseTokenVerifier;
use Closure;
use Illuminate\Http\Request;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

class VerifyFirebaseAuth
{
    public function __construct(
        private readonly FirebaseTokenVerifier $verifier,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $idToken = $request->bearerToken();

        if (! is_string($idToken) || $idToken === '') {
            return response()->json(['message' => 'Missing Firebase bearer token.'], Response::HTTP_UNAUTHORIZED);
        }

        $deviceId = $request->header('X-Device-Id');

        if (! is_string($deviceId) || trim($deviceId) === '') {
            return response()->json(['message' => 'Missing X-Device-Id header.'], Response::HTTP_UNAUTHORIZED);
        }

        try {
            if ((bool) config('services.firebase.app_check_enabled', true)) {
                $appCheckToken = $request->header('X-Firebase-AppCheck');

                if (! is_string($appCheckToken) || $appCheckToken === '') {
                    return response()->json(['message' => 'Missing X-Firebase-AppCheck header.'], Response::HTTP_UNAUTHORIZED);
                }

                $this->verifier->verifyAppCheckToken($appCheckToken);
            }

            $claims = $this->verifier->verifyIdToken($idToken);
        } catch (RuntimeException $exception) {
            return response()->json(['message' => $exception->getMessage()], Response::HTTP_UNAUTHORIZED);
        }

        $request->attributes->set('firebase_claims', $claims);
        $request->attributes->set('firebase_uid', (string) ($claims['sub'] ?? ''));
        $request->attributes->set('firebase_device_id', trim($deviceId));

        return $next($request);
    }
}
