<?php

namespace App\Http\Controllers;

use App\Models\OAuthClient;
use App\Models\Role;
use App\Models\SsoUserRegistration;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SsoPortalController extends Controller
{
    /**
     * Display the SSO App Launcher (Favorite + All Applications).
     */
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $search = $request->string('search')->trim()->toString();

        $registeredClientIds = SsoUserRegistration::query()
            ->where('user_id', $user->id)
            ->pluck('oauth_client_id')
            ->all();

        $directClientIds = $user->roles()
            ->whereNotNull('oauth_client_id')
            ->pluck('oauth_client_id')
            ->all();

        $groupClientIds = Role::query()
            ->whereNotNull('oauth_client_id')
            ->whereHas('groups.users', fn (Builder $query) => $query->where('users.id', $user->id))
            ->pluck('oauth_client_id')
            ->all();

        /** @var array<int, string> $allowedRestrictedIds */
        $allowedRestrictedIds = array_values(array_unique([
            ...$registeredClientIds,
            ...$directClientIds,
            ...$groupClientIds,
        ]));

        /** @var array<int, string> $favoriteIds */
        $favoriteIds = $user->favoriteApps()
            ->pluck('oauth_clients.id')
            ->map(fn (mixed $id): string => (string) $id)
            ->all();

        $clients = OAuthClient::query()
            ->withCount('roles')
            ->where('revoked', false)
            ->where(function (Builder $query) use ($allowedRestrictedIds): void {
                $query->where('require_registration', false);

                if ($allowedRestrictedIds !== []) {
                    $query->orWhereIn('id', $allowedRestrictedIds);
                }
            })
            ->when($search !== '', function (Builder $query) use ($search): void {
                $like = "%{$search}%";
                $query->where(function (Builder $sub) use ($like): void {
                    $sub->where('name', 'like', $like)
                        ->orWhere('description', 'like', $like)
                        ->orWhere('origin_url', 'like', $like);
                });
            })
            ->orderBy('name')
            ->get();

        $formattedApps = $clients->map(function (OAuthClient $client) use ($favoriteIds): array {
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
                'users_count' => 0,
                'active_tokens_count' => 0,
                'created_at' => $client->created_at?->toIso8601String(),
                'launch_url' => $this->resolveLaunchUrl($client),
                'is_favorite' => in_array($clientId, $favoriteIds, true),
            ];
        })->values();

        $favoriteApps = $formattedApps
            ->filter(fn (array $app): bool => $app['is_favorite'])
            ->values()
            ->all();

        return Inertia::render('sso/portal/index', [
            'favoriteApps' => $favoriteApps,
            'applications' => $formattedApps->all(),
            'filters' => [
                'search' => $search,
            ],
            'baseUrl' => rtrim((string) config('app.url'), '/'),
        ]);
    }

    /**
     * Toggle an SSO application in the authenticated user's favorites.
     */
    public function toggleFavorite(Request $request, OAuthClient $ssoClient): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $clientId = (string) $ssoClient->getKey();

        if ($user->favoriteApps()->where('oauth_clients.id', $clientId)->exists()) {
            $user->favoriteApps()->detach($clientId);

            return redirect()->route('sso.portal.index')
                ->with('success', "{$ssoClient->name} removed from favorites.");
        }

        $user->favoriteApps()->attach($clientId);

        return redirect()->route('sso.portal.index')
            ->with('success', "{$ssoClient->name} added to favorites.");
    }

    /**
     * Build the launch URL for an SSO application using origin_url and redirect_path.
     */
    protected function resolveLaunchUrl(OAuthClient $client): ?string
    {
        $origin = is_string($client->origin_url) ? trim($client->origin_url) : '';
        $redirectPath = is_string($client->redirect_path) ? trim($client->redirect_path) : '';

        if ($origin !== '') {
            if ($redirectPath !== '') {
                return rtrim($origin, '/').'/'.ltrim($redirectPath, '/');
            }

            return $origin;
        }

        return $client->redirect_uris[0] ?? null;
    }
}
