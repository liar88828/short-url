<?php

namespace App\Http\Controllers;

use App\Http\Requests\Sso\UpsertClientRoleRequest;
use App\Models\OAuthClient;
use App\Models\Role;
use App\Models\SsoUserRegistration;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SsoClientRoleController extends Controller
{
    /**
     * Display the paginated roles belonging to a specific SSO application.
     */
    public function index(Request $request, OAuthClient $ssoClient): Response
    {
        $search = $request->string('search')->trim()->toString();
        $perPage = $request->integer('per_page', 10);

        if (! in_array($perPage, [10, 25, 50, 100], true)) {
            $perPage = 10;
        }

        $paginator = $ssoClient->roles()
            ->withCount('users')
            ->with(['users' => fn ($query) => $query->select(['users.id', 'users.name', 'users.email', 'users.username'])->orderBy('users.name')])
            ->when($search !== '', function (Builder $query) use ($search): void {
                $like = "%{$search}%";
                $query->where(function (Builder $sub) use ($like): void {
                    $sub->where('name', 'like', $like)
                        ->orWhere('slug', 'like', $like)
                        ->orWhere('uuid', 'like', $like)
                        ->orWhere('description', 'like', $like);
                });
            })
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        $roles = [
            'data' => collect($paginator->items())->map(fn (Role $role): array => [
                'id' => $role->id,
                'uuid' => $role->uuid ?? (string) $role->id,
                'name' => $role->name,
                'slug' => $role->slug,
                'description' => $role->description,
                'users_count' => (int) ($role->getAttribute('users_count') ?? 0),
                'users' => $role->users->map(fn (User $user): array => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'username' => $user->username,
                ])->values()->all(),
            ])->values()->all(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem() ?? 0,
            'to' => $paginator->lastItem() ?? 0,
        ];

        $availableUsers = User::query()
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'username'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'username' => $user->username,
            ])
            ->values()
            ->all();

        return Inertia::render('sso/clients/roles', [
            'client' => [
                'id' => (string) $ssoClient->getKey(),
                'name' => $ssoClient->name,
                'description' => $ssoClient->description,
            ],
            'roles' => $roles,
            'availableUsers' => $availableUsers,
            'filters' => [
                'search' => $search,
                'per_page' => $perPage,
            ],
        ]);
    }

    /**
     * Create a new role for the given SSO application.
     */
    public function store(UpsertClientRoleRequest $request, OAuthClient $ssoClient): RedirectResponse
    {
        $name = $request->string('name')->trim()->toString();
        $slug = $request->string('slug')->trim()->toString();
        $description = $request->string('description')->trim()->toString();

        $ssoClient->roles()->create([
            'name' => $name,
            'slug' => $slug !== '' ? $slug : Str::slug($name),
            'description' => $description !== '' ? $description : null,
        ]);

        return redirect()->route('sso.clients.roles.index', $ssoClient)
            ->with('success', 'Application role created successfully.');
    }

    /**
     * Update an existing role belonging to the given SSO application.
     */
    public function update(UpsertClientRoleRequest $request, OAuthClient $ssoClient, Role $role): RedirectResponse
    {
        abort_unless($role->oauth_client_id === (string) $ssoClient->getKey(), 404);

        $name = $request->string('name')->trim()->toString();
        $slug = $request->string('slug')->trim()->toString();
        $description = $request->string('description')->trim()->toString();

        $role->update([
            'name' => $name,
            'slug' => $slug !== '' ? $slug : Str::slug($name),
            'description' => $description !== '' ? $description : null,
        ]);

        return redirect()->route('sso.clients.roles.index', $ssoClient)
            ->with('success', 'Application role updated successfully.');
    }

    /**
     * Delete a role belonging to the given SSO application.
     */
    public function destroy(OAuthClient $ssoClient, Role $role): RedirectResponse
    {
        abort_unless($role->oauth_client_id === (string) $ssoClient->getKey(), 404);

        $role->delete();

        return redirect()->route('sso.clients.roles.index', $ssoClient)
            ->with('success', 'Application role deleted.');
    }

    /**
     * Assign a user to an application role and ensure app registration exists.
     */
    public function attachUser(Request $request, OAuthClient $ssoClient, Role $role): RedirectResponse
    {
        abort_unless($role->oauth_client_id === (string) $ssoClient->getKey(), 404);

        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $userId = (int) $validated['user_id'];

        $role->users()->syncWithoutDetaching([$userId]);

        SsoUserRegistration::query()->firstOrCreate([
            'user_id' => $userId,
            'oauth_client_id' => (string) $ssoClient->getKey(),
        ]);

        return redirect()->route('sso.clients.roles.index', $ssoClient)
            ->with('success', 'User added to role successfully.');
    }

    /**
     * Remove a user from an application role.
     */
    public function detachUser(OAuthClient $ssoClient, Role $role, User $user): RedirectResponse
    {
        abort_unless($role->oauth_client_id === (string) $ssoClient->getKey(), 404);

        $role->users()->detach($user->id);

        return redirect()->route('sso.clients.roles.index', $ssoClient)
            ->with('success', 'User removed from role.');
    }
}
