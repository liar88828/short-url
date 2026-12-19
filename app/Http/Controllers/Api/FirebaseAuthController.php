<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class FirebaseAuthController extends Controller
{
    public function link(Request $request): JsonResponse
    {
        $firebaseUid = (string) $request->attributes->get('firebase_uid', '');
        /** @var array<string, mixed> $claims */
        $claims = $request->attributes->get('firebase_claims', []);
        $email = isset($claims['email']) && is_string($claims['email']) ? strtolower(trim($claims['email'])) : '';
        $emailVerified = (bool) ($claims['email_verified'] ?? false);

        if ($firebaseUid === '') {
            return response()->json(['message' => 'Missing Firebase UID.'], Response::HTTP_UNAUTHORIZED);
        }

        $user = User::query()->where('firebase_uid', $firebaseUid)->first();

        if ($user === null && $email !== '') {
            if (! $emailVerified) {
                return response()->json(['message' => 'Firebase email must be verified before linking.'], Response::HTTP_FORBIDDEN);
            }

            $user = User::query()->whereRaw('LOWER(email) = ?', [$email])->first();
        }

        if ($user === null) {
            return response()->json(['message' => 'No matching account found for this Firebase user.'], Response::HTTP_NOT_FOUND);
        }

        if ($user->is_locked) {
            return response()->json(['message' => 'Account is locked.'], Response::HTTP_FORBIDDEN);
        }

        if ($user->firebase_uid !== null && $user->firebase_uid !== $firebaseUid) {
            return response()->json(['message' => 'Account is already linked to another Firebase UID.'], Response::HTTP_CONFLICT);
        }

        if ($user->firebase_uid !== $firebaseUid) {
            $user->forceFill([
                'firebase_uid' => $firebaseUid,
                'firebase_linked_at' => now(),
            ])->save();
        }

        return response()->json([
            'linked' => true,
            'user' => [
                'id' => $user->id,
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }
}
