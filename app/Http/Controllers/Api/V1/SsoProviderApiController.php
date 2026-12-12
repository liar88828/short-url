<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\SsoApiKey;
use App\Models\User;
use App\Services\SsoApiKeyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SsoProviderApiController extends Controller
{
    public function __construct(
        public SsoApiKeyService $apiKeys,
    ) {}

    /**
     * Verify an external provider API key, IP, permission, and rate limit.
     */
    public function verify(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'key' => ['nullable', 'string'],
            'method' => ['required', 'string', 'max:16'],
            'path' => ['required', 'string', 'max:2048'],
            'ip' => ['nullable', 'ip'],
            'provider' => ['nullable', 'string', 'max:255'],
        ]);

        $plainKey = $validated['key']
            ?? $request->header('X-API-Key')
            ?? $request->bearerToken();

        if (! is_string($plainKey) || trim($plainKey) === '') {
            return response()->json(['valid' => false, 'message' => 'API key is missing.'], 401);
        }

        $apiKey = $this->apiKeys->findByPlainKey($plainKey);

        if ($apiKey === null) {
            return response()->json(['valid' => false, 'message' => 'Invalid API key.'], 401);
        }

        if (isset($validated['provider']) && $validated['provider'] !== '' && $apiKey->provider !== $validated['provider']) {
            return response()->json(['valid' => false, 'message' => 'API key does not match provider.'], 403);
        }

        $clientIp = $validated['ip'] ?? $request->ip();

        if (! $this->apiKeys->isIpAllowed($apiKey, is_string($clientIp) ? $clientIp : null)) {
            return response()->json(['valid' => false, 'message' => 'IP address is not allowed.'], 403);
        }

        $rate = $this->apiKeys->consumeRateLimit($apiKey);

        if (! $rate['allowed']) {
            return response()->json([
                'valid' => false,
                'message' => 'Rate limit exceeded.',
                'retry_after' => $rate['retry_after'],
            ], 429);
        }

        if (! $this->apiKeys->hasPermission($apiKey, $validated['method'], $validated['path'])) {
            return response()->json(['valid' => false, 'message' => 'Permission denied for this resource.'], 403);
        }

        $apiKey->forceFill(['last_used_at' => now()])->saveQuietly();

        return response()->json([
            'valid' => true,
            'id' => $apiKey->uuid,
            'name' => $apiKey->name,
            'provider' => $apiKey->provider,
            'rate_limit' => $rate['limit'],
            'used' => $rate['used'],
            'remaining' => $rate['remaining'],
        ]);
    }

    /**
     * List all registered API keys (without exposing raw hashes).
     */
    public function listApiKeys(): JsonResponse
    {
        $keys = SsoApiKey::query()
            ->latest()
            ->get()
            ->map(fn (SsoApiKey $apiKey): array => $this->formatApiKey($apiKey))
            ->values();

        return response()->json(['data' => $keys]);
    }

    /**
     * Show a single API key resource by UUID.
     */
    public function showApiKey(string $apiKeyId): JsonResponse
    {
        $apiKey = SsoApiKey::query()->where('uuid', $apiKeyId)->firstOrFail();

        return response()->json(['data' => $this->formatApiKey($apiKey)]);
    }

    /**
     * Create a new API key via the internal v1 API.
     */
    public function storeApiKey(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'provider' => ['nullable', 'string', 'max:255'],
            'rate_limit' => ['integer', 'min:1', 'max:1000000'],
            'allowed_ips' => ['required', 'array', 'min:1'],
            'allowed_ips.*' => ['required', 'string', 'max:64'],
            'permissions' => ['required', 'array', 'min:1'],
            'permissions.*' => ['required', 'string', 'max:500'],
        ]);

        $plainKey = SsoApiKey::generatePlainKey();

        $apiKey = SsoApiKey::query()->create([
            'name' => $validated['name'],
            'key_hash' => SsoApiKey::hashKey($plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
            'provider' => $validated['provider'] ?? null,
            'rate_limit' => $validated['rate_limit'] ?? 60,
            'allowed_ips' => $validated['allowed_ips'],
            'permissions' => $validated['permissions'],
        ]);

        return response()->json([
            'data' => [
                ...$this->formatApiKey($apiKey),
                'key' => $plainKey,
            ],
        ], 201);
    }

    /**
     * Update an API key resource by UUID.
     */
    public function updateApiKey(Request $request, string $apiKeyId): JsonResponse
    {
        $apiKey = SsoApiKey::query()->where('uuid', $apiKeyId)->firstOrFail();

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'provider' => ['nullable', 'string', 'max:255'],
            'rate_limit' => ['sometimes', 'integer', 'min:1', 'max:1000000'],
            'allowed_ips' => ['sometimes', 'required', 'array', 'min:1'],
            'allowed_ips.*' => ['required', 'string', 'max:64'],
            'permissions' => ['sometimes', 'required', 'array', 'min:1'],
            'permissions.*' => ['required', 'string', 'max:500'],
        ]);

        $apiKey->update($validated);

        return response()->json(['data' => $this->formatApiKey($apiKey)]);
    }

    /**
     * Delete an API key resource by UUID.
     */
    public function destroyApiKey(string $apiKeyId): JsonResponse
    {
        $apiKey = SsoApiKey::query()->where('uuid', $apiKeyId)->firstOrFail();
        $apiKey->delete();

        return response()->json(['deleted' => true]);
    }

    /**
     * List SSO users for internal API consumers.
     */
    public function listUsers(): JsonResponse
    {
        $users = User::query()
            ->with(['roles:id,name,slug', 'groups:id,name,slug'])
            ->latest()
            ->get()
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'username' => $user->username,
                'email' => $user->email,
                'work_email' => $user->work_email,
                'mobile_phone' => $user->mobile_phone,
                'birthdate' => $user->birthdate?->toDateString(),
                'is_locked' => $user->is_locked,
                'roles' => $user->roles->pluck('slug')->values()->all(),
                'groups' => $user->groups->pluck('slug')->values()->all(),
            ])
            ->values();

        return response()->json(['data' => $users]);
    }

    /**
     * Show a single SSO user.
     */
    public function showUser(User $user): JsonResponse
    {
        $user->load(['roles:id,name,slug', 'groups:id,name,slug']);

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'username' => $user->username,
                'email' => $user->email,
                'work_email' => $user->work_email,
                'mobile_phone' => $user->mobile_phone,
                'birthdate' => $user->birthdate?->toDateString(),
                'is_locked' => $user->is_locked,
                'roles' => $user->roles->pluck('slug')->values()->all(),
                'groups' => $user->groups->pluck('slug')->values()->all(),
            ],
        ]);
    }

    /**
     * List registered SSO applications.
     */
    public function listApplications(): JsonResponse
    {
        $apps = OAuthClient::query()
            ->with('roles:id,uuid,oauth_client_id,name,slug')
            ->latest()
            ->get()
            ->map(fn (OAuthClient $client): array => [
                'id' => (string) $client->getKey(),
                'name' => $client->name,
                'description' => $client->description,
                'origin_url' => $client->origin_url,
                'redirect_uris' => $client->redirect_uris,
                'revoked' => (bool) $client->revoked,
                'roles' => $client->roles->pluck('slug')->values()->all(),
            ])
            ->values();

        return response()->json(['data' => $apps]);
    }

    /**
     * List registered SSO groups.
     */
    public function listGroups(): JsonResponse
    {
        $groups = Group::query()
            ->with('roles:id,name,slug')
            ->orderBy('name')
            ->get()
            ->map(fn (Group $group): array => [
                'id' => $group->uuid ?? (string) $group->id,
                'name' => $group->name,
                'slug' => $group->slug,
                'roles' => $group->roles->pluck('slug')->values()->all(),
            ])
            ->values();

        return response()->json(['data' => $groups]);
    }

    /**
     * @return array<string, mixed>
     */
    protected function formatApiKey(SsoApiKey $apiKey): array
    {
        return [
            'id' => $apiKey->uuid,
            'name' => $apiKey->name,
            'masked_key' => $apiKey->maskedKey(),
            'provider' => $apiKey->provider,
            'rate_limit' => $apiKey->rate_limit,
            'usage' => $this->apiKeys->currentUsage($apiKey),
            'allowed_ips' => $apiKey->allowed_ips,
            'permissions' => $apiKey->permissions,
            'last_used_at' => $apiKey->last_used_at?->toIso8601String(),
            'created_at' => $apiKey->created_at?->toIso8601String(),
        ];
    }
}
