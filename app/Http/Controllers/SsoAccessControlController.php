<?php

namespace App\Http\Controllers;

use App\Http\Requests\Sso\SyncUserAccessRequest;
use App\Http\Requests\Sso\UpsertGroupRequest;
use App\Http\Requests\Sso\UpsertRoleRequest;
use App\Models\Group;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SsoAccessControlController extends Controller
{
    /**
     * Display the SSO roles, groups, and user assignments page.
     */
    public function index(): Response
    {
        $roles = Role::query()
            ->withCount('users')
            ->orderBy('name')
            ->get()
            ->map(fn (Role $role): array => [
                'id' => $role->id,
                'name' => $role->name,
                'slug' => $role->slug,
                'description' => $role->description,
                'users_count' => (int) ($role->getAttribute('users_count') ?? 0),
            ])
            ->values()
            ->all();

        $groups = Group::query()
            ->withCount('users')
            ->orderBy('name')
            ->get()
            ->map(fn (Group $group): array => [
                'id' => $group->id,
                'name' => $group->name,
                'slug' => $group->slug,
                'description' => $group->description,
                'users_count' => (int) ($group->getAttribute('users_count') ?? 0),
            ])
            ->values()
            ->all();

        $users = User::query()
            ->with(['roles:id,name,slug', 'groups:id,name,slug'])
            ->orderBy('name')
            ->get(['id', 'name', 'email'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $user->roles->map(fn (Role $role): array => [
                    'id' => $role->id,
                    'name' => $role->name,
                    'slug' => $role->slug,
                ])->values()->all(),
                'groups' => $user->groups->map(fn (Group $group): array => [
                    'id' => $group->id,
                    'name' => $group->name,
                    'slug' => $group->slug,
                ])->values()->all(),
            ])
            ->values()
            ->all();

        return Inertia::render('sso/access-control/index', [
            'roles' => $roles,
            'groups' => $groups,
            'users' => $users,
        ]);
    }

    /**
     * Create a new role.
     */
    public function storeRole(UpsertRoleRequest $request): RedirectResponse
    {
        $name = $request->string('name')->trim()->toString();
        $slug = $request->string('slug')->trim()->toString();

        Role::query()->create([
            'name' => $name,
            'slug' => $slug !== '' ? $slug : Str::slug($name),
            'description' => $request->validated('description'),
        ]);

        return redirect()->route('sso.access-control.index')
            ->with('success', 'Role created successfully.');
    }

    /**
     * Update an existing role.
     */
    public function updateRole(UpsertRoleRequest $request, Role $role): RedirectResponse
    {
        $name = $request->string('name')->trim()->toString();
        $slug = $request->string('slug')->trim()->toString();

        $role->update([
            'name' => $name,
            'slug' => $slug !== '' ? $slug : Str::slug($name),
            'description' => $request->validated('description'),
        ]);

        return redirect()->route('sso.access-control.index')
            ->with('success', 'Role updated successfully.');
    }

    /**
     * Delete a role.
     */
    public function destroyRole(Role $role): RedirectResponse
    {
        $role->delete();

        return redirect()->route('sso.access-control.index')
            ->with('success', 'Role deleted.');
    }

    /**
     * Create a new group.
     */
    public function storeGroup(UpsertGroupRequest $request): RedirectResponse
    {
        $name = $request->string('name')->trim()->toString();
        $slug = $request->string('slug')->trim()->toString();

        Group::query()->create([
            'name' => $name,
            'slug' => $slug !== '' ? $slug : Str::slug($name),
            'description' => $request->validated('description'),
        ]);

        return redirect()->route('sso.access-control.index')
            ->with('success', 'Group created successfully.');
    }

    /**
     * Update an existing group.
     */
    public function updateGroup(UpsertGroupRequest $request, Group $group): RedirectResponse
    {
        $name = $request->string('name')->trim()->toString();
        $slug = $request->string('slug')->trim()->toString();

        $group->update([
            'name' => $name,
            'slug' => $slug !== '' ? $slug : Str::slug($name),
            'description' => $request->validated('description'),
        ]);

        return redirect()->route('sso.access-control.index')
            ->with('success', 'Group updated successfully.');
    }

    /**
     * Delete a group.
     */
    public function destroyGroup(Group $group): RedirectResponse
    {
        $group->delete();

        return redirect()->route('sso.access-control.index')
            ->with('success', 'Group deleted.');
    }

    /**
     * Sync roles and groups assigned to a user.
     */
    public function syncUserAccess(SyncUserAccessRequest $request, User $user): RedirectResponse
    {
        /** @var array<int, int> $roleIds */
        $roleIds = $request->validated('role_ids');
        /** @var array<int, int> $groupIds */
        $groupIds = $request->validated('group_ids');

        $user->roles()->sync($roleIds);
        $user->groups()->sync($groupIds);

        return redirect()->route('sso.access-control.index')
            ->with('success', "Updated roles and groups for {$user->name}.");
    }
}
