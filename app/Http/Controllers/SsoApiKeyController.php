<?php

namespace App\Http\Controllers;

use App\Http\Requests\Sso\StoreSsoApiKeyRequest;
use App\Http\Requests\Sso\UpdateSsoApiKeyRequest;
use App\Models\OAuthClient;
use App\Models\SsoApiKey;
use App\Services\SsoApiKeyService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SsoApiKeyController extends Controller
{
    public function __construct(
        public SsoApiKeyService $apiKeys,
    ) {}

    /**
     * List of built-in internal API v1 resource endpoints.
     *
     * @var list<string>
     */
    private const INTERNAL_API_RESOURCES = [
        'GET:/api/v1/api-keys',
        'POST:/api/v1/api-keys',
        'GET:/api/v1/api-keys/{apiKeyId}',
        'PUT:/api/v1/api-keys/{apiKeyId}',
        'DELETE:/api/v1/api-keys/{apiKeyId}',
        'GET:/api/v1/users',
        'GET:/api/v1/users/{user}',
        'GET:/api/v1/applications',
        'GET:/api/v1/groups',
    ];

    /**
     * Display the paginated SSO API Keys management page.
     */
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $perPage = $request->integer('per_page', 10);

        if (! in_array($perPage, [10, 25, 50, 100], true)) {
            $perPage = 10;
        }

        $paginator = SsoApiKey::query()
            ->when($search !== '', function (Builder $query) use ($search): void {
                $like = "%{$search}%";
                $query->where(function (Builder $sub) use ($like): void {
                    $sub->where('name', 'like', $like)
                        ->orWhere('uuid', 'like', $like)
                        ->orWhere('provider', 'like', $like)
                        ->orWhere('key_last_chars', 'like', $like);
                });
            })
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        $apiKeys = [
            'data' => collect($paginator->items())->map(fn (SsoApiKey $apiKey): array => [
                'id' => $apiKey->id,
                'uuid' => $apiKey->uuid,
                'name' => $apiKey->name,
                'masked_key' => $apiKey->maskedKey(),
                'plain_key' => $apiKey->encrypted_key,
                'provider' => $apiKey->provider,
                'rate_limit' => $apiKey->rate_limit,
                'usage' => $this->apiKeys->currentUsage($apiKey),
                'allowed_ips' => $apiKey->allowed_ips,
                'permissions' => $apiKey->permissions,
                'last_used_at' => $apiKey->last_used_at?->toIso8601String(),
                'created_at' => $apiKey->created_at?->toIso8601String(),
            ])->values()->all(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem() ?? 0,
            'to' => $paginator->lastItem() ?? 0,
        ];

        $providers = OAuthClient::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (OAuthClient $client): array => [
                'id' => (string) $client->getKey(),
                'name' => $client->name,
            ])
            ->values()
            ->all();

        $baseV1Url = rtrim((string) config('app.url'), '/').'/api/v1';

        return Inertia::render('sso/api-keys/index', [
            'apiKeys' => $apiKeys,
            'filters' => [
                'search' => $search,
                'per_page' => $perPage,
            ],
            'providers' => $providers,
            'baseV1Url' => $baseV1Url,
            'internalResources' => self::INTERNAL_API_RESOURCES,
        ]);
    }

    /**
     * Create a new API key.
     */
    public function store(StoreSsoApiKeyRequest $request): RedirectResponse
    {
        $plainKey = SsoApiKey::generatePlainKey();
        $provider = $request->string('provider')->trim()->toString();

        SsoApiKey::query()->create([
            'name' => $request->string('name')->trim()->toString(),
            'key_hash' => SsoApiKey::hashKey($plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
            'provider' => $provider !== '' ? $provider : null,
            'rate_limit' => $request->integer('rate_limit', 60),
            'allowed_ips' => $this->apiKeys->parseLines($request->string('allowed_ips')->toString()),
            'permissions' => $this->normalizePermissions($this->apiKeys->parseLines($request->string('permissions')->toString())),
        ]);

        return redirect()->route('sso.api-keys.index')
            ->with('success', 'API key created successfully.');
    }

    /**
     * Update an existing API key (and optionally rotate its secret).
     */
    public function update(UpdateSsoApiKeyRequest $request, SsoApiKey $ssoApiKey): RedirectResponse
    {
        $provider = $request->string('provider')->trim()->toString();

        $attributes = [
            'name' => $request->string('name')->trim()->toString(),
            'provider' => $provider !== '' ? $provider : null,
            'rate_limit' => $request->integer('rate_limit', 60),
            'allowed_ips' => $this->apiKeys->parseLines($request->string('allowed_ips')->toString()),
            'permissions' => $this->normalizePermissions($this->apiKeys->parseLines($request->string('permissions')->toString())),
        ];

        if ($request->boolean('regenerate_key', false)) {
            $plainKey = SsoApiKey::generatePlainKey();
            $attributes['key_hash'] = SsoApiKey::hashKey($plainKey);
            $attributes['encrypted_key'] = $plainKey;
            $attributes['key_last_chars'] = substr($plainKey, -10);
        }

        $ssoApiKey->update($attributes);

        return redirect()->route('sso.api-keys.index')
            ->with('success', 'API key updated successfully.');
    }

    /**
     * Delete an API key.
     */
    public function destroy(SsoApiKey $ssoApiKey): RedirectResponse
    {
        $ssoApiKey->delete();

        return redirect()->route('sso.api-keys.index')
            ->with('success', 'API key deleted.');
    }

    /**
     * Normalize HTTP method prefixes on permission rules to uppercase.
     *
     * @param  array<int, string>  $permissions
     * @return array<int, string>
     */
    protected function normalizePermissions(array $permissions): array
    {
        return array_map(function (string $rule): string {
            if (! str_contains($rule, ':')) {
                return $rule;
            }

            [$method, $path] = explode(':', $rule, 2);

            return strtoupper(trim($method)).':/'.ltrim(trim($path), '/');
        }, $permissions);
    }
}
