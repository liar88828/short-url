<?php

namespace App\Http\Controllers;

use App\Http\Requests\Sso\UpsertGroupRequest;
use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\Role;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SsoGroupController extends Controller
{
    /**
     * Display the paginated SSO Groups directory with application roles mapping.
     */
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $perPage = $request->integer('per_page', 10);

        if (! in_array($perPage, [10, 25, 50, 100], true)) {
            $perPage = 10;
        }

        $paginator = Group::query()
            ->with(['roles.oauthClient:id,name'])
            ->withCount('users')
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

        $groups = [
            'data' => collect($paginator->items())->map(function (Group $group): array {
                $groupedRoles = $group->roles
                    ->groupBy(fn (Role $role): string => (string) ($role->oauth_client_id ?? 'global'))
                    ->map(function ($roles, string $clientKey): array {
                        /** @var Role $first */
                        $first = $roles->first();
                        $appName = $clientKey === 'global'
                            ? 'Global'
                            : ($first->oauthClient->name ?? $clientKey);

                        return [
                            'client_id' => $clientKey === 'global' ? null : $clientKey,
                            'client_name' => $appName,
                            'roles' => $roles->map(fn (Role $role): array => [
                                'id' => $role->id,
                                'name' => $role->name,
                                'slug' => $role->slug,
                            ])->values()->all(),
                        ];
                    })
                    ->values()
                    ->all();

                return [
                    'id' => $group->id,
                    'uuid' => $group->uuid ?? (string) $group->id,
                    'name' => $group->name,
                    'slug' => $group->slug,
                    'description' => $group->description,
                    'users_count' => (int) ($group->getAttribute('users_count') ?? 0),
                    'role_ids' => $group->roles->pluck('id')->values()->all(),
                    'application_roles' => $groupedRoles,
                    'created_at' => $group->created_at?->toIso8601String(),
                ];
            })->values()->all(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem() ?? 0,
            'to' => $paginator->lastItem() ?? 0,
        ];

        $applications = OAuthClient::query()
            ->with(['roles' => fn ($query) => $query->orderBy('name')])
            ->orderBy('name')
            ->get(['id', 'name'])
            ->filter(fn (OAuthClient $client): bool => $client->roles->isNotEmpty())
            ->map(fn (OAuthClient $client): array => [
                'id' => (string) $client->getKey(),
                'name' => $client->name,
                'roles' => $client->roles->map(fn (Role $role): array => [
                    'id' => $role->id,
                    'name' => $role->name,
                    'slug' => $role->slug,
                ])->values()->all(),
            ])
            ->values()
            ->all();

        $globalRoles = Role::query()
            ->whereNull('oauth_client_id')
            ->orderBy('name')
            ->get(['id', 'name', 'slug'])
            ->map(fn (Role $role): array => [
                'id' => $role->id,
                'name' => $role->name,
                'slug' => $role->slug,
            ])
            ->values()
            ->all();

        if ($globalRoles !== []) {
            $applications[] = [
                'id' => 'global',
                'name' => 'Global Roles',
                'roles' => $globalRoles,
            ];
        }

        return Inertia::render('sso/groups/index', [
            'groups' => $groups,
            'filters' => [
                'search' => $search,
                'per_page' => $perPage,
            ],
            'applications' => $applications,
        ]);
    }

    /**
     * Create a new SSO group and sync its assigned application roles.
     */
    public function store(UpsertGroupRequest $request): RedirectResponse
    {
        $name = $request->string('name')->trim()->toString();
        $slug = $request->string('slug')->trim()->toString();

        $group = Group::query()->create([
            'name' => $name,
            'slug' => $slug !== '' ? $slug : Str::slug($name),
            'description' => $request->validated('description'),
        ]);

        /** @var array<int, int> $roleIds */
        $roleIds = $request->validated('role_ids', []);
        $group->roles()->sync($roleIds);

        return redirect()->route('sso.groups.index')
            ->with('success', 'Group created successfully.');
    }

    /**
     * Update an existing SSO group and sync its assigned application roles.
     */
    public function update(UpsertGroupRequest $request, Group $group): RedirectResponse
    {
        $name = $request->string('name')->trim()->toString();
        $slug = $request->string('slug')->trim()->toString();

        $group->update([
            'name' => $name,
            'slug' => $slug !== '' ? $slug : Str::slug($name),
            'description' => $request->validated('description'),
        ]);

        if ($request->has('role_ids')) {
            /** @var array<int, int> $roleIds */
            $roleIds = $request->validated('role_ids', []);
            $group->roles()->sync($roleIds);
        }

        return redirect()->route('sso.groups.index')
            ->with('success', 'Group updated successfully.');
    }

    /**
     * Delete an SSO group.
     */
    public function destroy(Group $group): RedirectResponse
    {
        $group->delete();

        return redirect()->route('sso.groups.index')
            ->with('success', 'Group deleted.');
    }
}
