<?php

namespace App\Http\Controllers;

use App\Http\Requests\Sso\StoreSsoClientRequest;
use App\Http\Requests\Sso\UpdateSsoClientRequest;
use App\Models\OAuthClient;
use App\Models\Role;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;

class SsoClientController extends Controller
{
    public function __construct(
        public ClientRepository $clients,
    ) {}

    /**
     * Display the paginated SSO Applications management page.
     */
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $perPage = $request->integer('per_page', 10);

        if (! in_array($perPage, [10, 25, 50, 100], true)) {
            $perPage = 10;
        }

        $paginator = OAuthClient::query()
            ->withCount([
                'roles',
                'tokens as active_tokens_count' => fn (Builder $query) => $query
                    ->where('revoked', false)
                    ->where('expires_at', '>', now()),
            ])
            ->when($search !== '', function (Builder $query) use ($search): void {
                $like = "%{$search}%";
                $query->where(function (Builder $sub) use ($like): void {
                    $sub->where('name', 'like', $like)
                        ->orWhere('id', 'like', $like)
                        ->orWhere('description', 'like', $like)
                        ->orWhere('origin_url', 'like', $like);
                });
            })
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        $clientIds = collect($paginator->items())
            ->map(fn (OAuthClient $client): string => (string) $client->getKey())
            ->all();

        /** @var array<string, int> $usersCountByClient */
        $usersCountByClient = $clientIds === []
            ? []
            : DB::table('role_user')
                ->join('roles', 'roles.id', '=', 'role_user.role_id')
                ->whereIn('roles.oauth_client_id', $clientIds)
                ->groupBy('roles.oauth_client_id')
                ->selectRaw('roles.oauth_client_id as client_id, COUNT(DISTINCT role_user.user_id) as users_count')
                ->pluck('users_count', 'client_id')
                ->map(fn (mixed $count): int => (int) $count)
                ->all();

        $clients = [
            'data' => collect($paginator->items())->map(function (OAuthClient $client) use ($usersCountByClient): array {
                $clientId = (string) $client->getKey();

                return [
                    'id' => $clientId,
                    'name' => $client->name,
                    'description' => $client->description,
                    'client_secret' => $client->encrypted_secret,
                    'redirect_uris' => $client->redirect_uris,
                    'origin_url' => $client->origin_url,
                    'secondary_urls' => $client->secondary_urls ?? [],
                    'logout_url' => $client->logout_url,
                    'redirect_path' => $client->redirect_path,
                    'logo_url' => $client->logoUrl(),
                    'grant_types' => $client->grant_types,
                    'confidential' => $client->confidential(),
                    'require_registration' => $client->require_registration,
                    'skip_authorization' => $client->skip_authorization,
                    'revoked' => (bool) $client->revoked,
                    'roles_count' => (int) ($client->getAttribute('roles_count') ?? 0),
                    'users_count' => $usersCountByClient[$clientId] ?? 0,
                    'active_tokens_count' => (int) ($client->getAttribute('active_tokens_count') ?? 0),
                    'created_at' => $client->created_at?->toIso8601String(),
                ];
            })->values()->all(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem() ?? 0,
            'to' => $paginator->lastItem() ?? 0,
        ];

        $availableScopes = Passport::scopes()
            ->map(fn ($scope): array => [
                'id' => $scope->id,
                'description' => $scope->description,
            ])
            ->values()
            ->all();

        return Inertia::render('sso/clients/index', [
            'clients' => $clients,
            'filters' => [
                'search' => $search,
                'per_page' => $perPage,
            ],
            'availableScopes' => $availableScopes,
            'baseUrl' => rtrim((string) config('app.url'), '/'),
        ]);
    }

    /**
     * Create a new OAuth2 authorization code SSO application and its initial roles.
     */
    public function store(StoreSsoClientRequest $request): RedirectResponse
    {
        $secondaryUrls = $this->resolveSecondaryUrls($request);
        $redirectUris = $this->resolveRedirectUris($request, $secondaryUrls);
        $requireClientAuth = $request->boolean('confidential', true);

        $client = $this->clients->createAuthorizationCodeGrantClient(
            name: $request->string('name')->trim()->toString(),
            redirectUris: $redirectUris,
            confidential: true,
            user: $request->user(),
        );

        $logoPath = $request->hasFile('logo')
            ? $request->file('logo')?->store('sso-logos', 'public')
            : null;

        $client->forceFill([
            'description' => $this->nullableTrim($request->string('description')->toString()),
            'encrypted_secret' => $client->plainSecret,
            'require_client_auth' => $requireClientAuth,
            'require_registration' => $request->boolean('require_registration', false),
            'skip_authorization' => $request->boolean('skip_authorization', false),
            'origin_url' => $this->nullableTrim($request->string('origin_url')->toString()),
            'secondary_urls' => $secondaryUrls,
            'logout_url' => $this->nullableTrim($request->string('logout_url')->toString()),
            'redirect_path' => $this->nullableTrim($request->string('redirect_path')->toString()),
            'logo_path' => is_string($logoPath) ? $logoPath : null,
        ])->save();

        $this->createInitialRoles((string) $client->getKey(), $request->array('roles'));

        $redirect = $request->boolean('from_portal')
            ? redirect()->back()
            : redirect()->route('sso.clients.index');

        return $redirect
            ->with('success', 'SSO application created successfully.')
            ->with('createdClient', [
                'id' => (string) $client->getKey(),
                'name' => $client->name,
                'secret' => $client->plainSecret,
                'redirect_uri' => $redirectUris[0] ?? '',
            ]);
    }

    /**
     * Update an existing OAuth2 SSO application.
     */
    public function update(UpdateSsoClientRequest $request, OAuthClient $ssoClient): RedirectResponse
    {
        $secondaryUrls = $this->resolveSecondaryUrls($request);
        $redirectUris = $this->resolveRedirectUris($request, $secondaryUrls);

        $attributes = [
            'name' => $request->string('name')->trim()->toString(),
            'description' => $this->nullableTrim($request->string('description')->toString()),
            'redirect_uris' => $redirectUris,
            'origin_url' => $this->nullableTrim($request->string('origin_url')->toString()),
            'secondary_urls' => $secondaryUrls,
            'logout_url' => $this->nullableTrim($request->string('logout_url')->toString()),
            'redirect_path' => $this->nullableTrim($request->string('redirect_path')->toString()),
            'require_client_auth' => $request->boolean('confidential', (bool) $ssoClient->require_client_auth),
            'require_registration' => $request->boolean('require_registration', $ssoClient->require_registration),
            'skip_authorization' => $request->boolean('skip_authorization', $ssoClient->skip_authorization),
            'revoked' => $request->boolean('revoked', (bool) $ssoClient->revoked),
        ];

        if ($request->hasFile('logo')) {
            if (is_string($ssoClient->logo_path) && $ssoClient->logo_path !== '') {
                Storage::disk('public')->delete($ssoClient->logo_path);
            }

            $storedPath = $request->file('logo')?->store('sso-logos', 'public');
            $attributes['logo_path'] = is_string($storedPath) ? $storedPath : null;
        }

        $ssoClient->forceFill($attributes)->save();

        return $this->redirectAfterMutation($request)
            ->with('success', 'SSO application updated successfully.');
    }

    /**
     * Toggle the revoked status of an SSO application.
     */
    public function toggleRevoke(OAuthClient $ssoClient): RedirectResponse
    {
        $nextRevoked = ! (bool) $ssoClient->revoked;

        $ssoClient->forceFill(['revoked' => $nextRevoked])->save();

        if ($nextRevoked) {
            $ssoClient->tokens()->where('revoked', false)->update(['revoked' => true]);
        }

        return redirect()->route('sso.clients.index')
            ->with('success', $nextRevoked ? 'SSO application revoked.' : 'SSO application restored.');
    }

    /**
     * Regenerate the client secret for a confidential SSO application.
     */
    public function regenerateSecret(Request $request, OAuthClient $ssoClient): RedirectResponse
    {
        $plainSecret = Str::random(40);

        $ssoClient->forceFill([
            'secret' => $plainSecret,
            'encrypted_secret' => $plainSecret,
        ])->save();

        return $this->redirectAfterMutation($request)
            ->with('success', 'SSO application secret regenerated.')
            ->with('createdClient', [
                'id' => (string) $ssoClient->getKey(),
                'name' => $ssoClient->name,
                'secret' => $plainSecret,
                'redirect_uri' => $ssoClient->redirect_uris[0] ?? '',
            ]);
    }

    /**
     * Revoke tokens and delete an SSO application.
     */
    public function destroy(OAuthClient $ssoClient): RedirectResponse
    {
        $ssoClient->tokens()->update(['revoked' => true]);

        if (is_string($ssoClient->logo_path) && $ssoClient->logo_path !== '') {
            Storage::disk('public')->delete($ssoClient->logo_path);
        }

        $ssoClient->delete();

        return redirect()->route('sso.clients.index')
            ->with('success', 'SSO application deleted.');
    }

    /**
     * Normalize secondary application URL entries.
     *
     * @return array<int, array{url: string, redirect_url: string, active: bool}>
     */
    protected function resolveSecondaryUrls(Request $request): array
    {
        $rawItems = $request->array('secondary_urls');
        $normalized = [];

        foreach ($rawItems as $item) {
            if (! is_array($item)) {
                continue;
            }

            $url = isset($item['url']) && is_string($item['url']) ? rtrim(trim($item['url']), '/') : '';

            if ($url === '') {
                continue;
            }

            $redirectUrl = isset($item['redirect_url']) && is_string($item['redirect_url']) && trim($item['redirect_url']) !== ''
                ? trim($item['redirect_url'])
                : $url.'/auth/callback';

            $active = filter_var($item['active'] ?? true, FILTER_VALIDATE_BOOLEAN);

            $normalized[] = [
                'url' => $url,
                'redirect_url' => $redirectUrl,
                'active' => $active,
            ];
        }

        return $normalized;
    }

    /**
     * Resolve redirect URIs from redirect_uris[] or single redirect_url, plus all active secondary URLs.
     *
     * @param  array<int, array{url: string, redirect_url: string, active: bool}>  $secondaryUrls
     * @return array<int, string>
     */
    protected function resolveRedirectUris(Request $request, array $secondaryUrls = []): array
    {
        $rawUris = $request->array('redirect_uris');

        if ($rawUris === [] && $request->filled('redirect_url')) {
            $rawUris = [$request->string('redirect_url')->toString()];
        }

        foreach ($secondaryUrls as $secondary) {
            if ($secondary['active']) {
                $rawUris[] = $secondary['redirect_url'];
            }
        }

        return $this->normalizeRedirectUris($rawUris);
    }

    /**
     * Normalize and deduplicate redirect URIs.
     *
     * @param  array<mixed>  $uris
     * @return array<int, string>
     */
    protected function normalizeRedirectUris(array $uris): array
    {
        $normalized = [];

        foreach ($uris as $uri) {
            if (! is_string($uri)) {
                continue;
            }

            $trimmed = trim($uri);

            if ($trimmed !== '' && ! in_array($trimmed, $normalized, true)) {
                $normalized[] = $trimmed;
            }
        }

        return $normalized;
    }

    /**
     * Create initial roles attached to a newly registered SSO application.
     *
     * @param  array<mixed>  $roles
     */
    protected function createInitialRoles(string $clientId, array $roles): void
    {
        $seenSlugs = [];

        foreach ($roles as $roleInput) {
            if (! is_array($roleInput)) {
                continue;
            }

            $name = isset($roleInput['name']) && is_string($roleInput['name']) ? trim($roleInput['name']) : '';

            if ($name === '') {
                continue;
            }

            $slug = Str::slug($name);

            if ($slug === '' || in_array($slug, $seenSlugs, true)) {
                continue;
            }

            $seenSlugs[] = $slug;
            $description = isset($roleInput['description']) && is_string($roleInput['description'])
                ? $this->nullableTrim($roleInput['description'])
                : null;

            Role::query()->create([
                'oauth_client_id' => $clientId,
                'name' => $name,
                'slug' => $slug,
                'description' => $description,
            ]);
        }
    }

    /**
     * Trim a string and return null when empty.
     */
    protected function nullableTrim(string $value): ?string
    {
        $trimmed = trim($value);

        return $trimmed !== '' ? $trimmed : null;
    }

    /**
     * Redirect back to the portal when mutated from it, otherwise to the clients index.
     */
    protected function redirectAfterMutation(Request $request): RedirectResponse
    {
        $referer = (string) $request->headers->get('referer', '');

        if (str_contains($referer, '/sso/portal')) {
            return redirect()->route('sso.portal.index');
        }

        return redirect()->route('sso.clients.index');
    }
}
