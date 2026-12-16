<?php

namespace App\Http\Controllers;

use App\Http\Requests\Sso\StoreSsoUserRequest;
use App\Http\Requests\Sso\UpdateSsoUserRequest;
use App\Models\Group;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SsoUserManagementController extends Controller
{
    /**
     * Display the paginated SSO Users directory.
     */
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $perPage = $request->integer('per_page', 10);

        if (! in_array($perPage, [10, 25, 50, 100], true)) {
            $perPage = 10;
        }

        $paginator = User::query()
            ->with(['roles:id,name,slug', 'groups:id,name,slug'])
            ->withCount([
                'tokens as active_tokens_count' => fn (Builder $query) => $query
                    ->where('revoked', false)
                    ->where('expires_at', '>', now()),
            ])
            ->when($search !== '', function (Builder $query) use ($search): void {
                $like = "%{$search}%";
                $query->where(function (Builder $sub) use ($like): void {
                    $sub->where('name', 'like', $like)
                        ->orWhere('first_name', 'like', $like)
                        ->orWhere('last_name', 'like', $like)
                        ->orWhere('email', 'like', $like)
                        ->orWhere('work_email', 'like', $like)
                        ->orWhere('username', 'like', $like)
                        ->orWhere('mobile_phone', 'like', $like);
                });
            })
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        $users = [
            'data' => collect($paginator->items())->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'username' => $user->username,
                'email' => $user->email,
                'work_email' => $user->work_email,
                'mobile_phone' => $user->mobile_phone,
                'birthdate' => $user->birthdate?->toDateString(),
                'image_url' => $user->image_url,
                'is_locked' => $user->is_locked,
                'active_tokens_count' => (int) ($user->getAttribute('active_tokens_count') ?? 0),
                'created_at' => $user->created_at?->toIso8601String(),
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
            ])->values()->all(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem() ?? 0,
            'to' => $paginator->lastItem() ?? 0,
        ];

        $roles = Role::query()
            ->with('oauthClient:id,name')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'oauth_client_id'])
            ->map(fn (Role $role): array => [
                'id' => $role->id,
                'name' => $role->name,
                'slug' => $role->slug,
                'application_name' => $role->oauthClient?->name,
            ])
            ->values()
            ->all();

        $groups = Group::query()->orderBy('name')->get(['id', 'name', 'slug'])->map(fn (Group $group): array => [
            'id' => $group->id,
            'name' => $group->name,
            'slug' => $group->slug,
        ])->values()->all();

        return Inertia::render('sso/users/index', [
            'users' => $users,
            'filters' => [
                'search' => $search,
                'per_page' => $perPage,
            ],
            'roles' => $roles,
            'groups' => $groups,
        ]);
    }

    /**
     * Create a new SSO user account.
     */
    public function store(StoreSsoUserRequest $request): RedirectResponse
    {
        $firstName = $request->string('first_name')->trim()->toString();
        $lastName = $request->string('last_name')->trim()->toString();
        $fullName = trim($firstName.' '.$lastName);
        $password = $request->string('password')->toString();

        $user = User::query()->create([
            'name' => $fullName,
            'first_name' => $firstName,
            'last_name' => $lastName !== '' ? $lastName : null,
            'username' => $this->nullableTrim($request->string('username')->toString()),
            'email' => $request->string('email')->trim()->toString(),
            'work_email' => $this->nullableTrim($request->string('work_email')->toString()),
            'mobile_phone' => $this->nullableTrim($request->string('mobile_phone')->toString()),
            'birthdate' => $this->nullableTrim($request->string('birthdate')->toString()),
            'image_url' => $this->nullableTrim($request->string('image_url')->toString()),
            'password' => $password !== '' ? $password : Str::random(24),
            'is_locked' => false,
        ]);

        $user->forceFill(['email_verified_at' => now()])->save();

        /** @var array<int, int> $roleIds */
        $roleIds = $request->validated('role_ids', []);
        /** @var array<int, int> $groupIds */
        $groupIds = $request->validated('group_ids', []);

        $user->roles()->sync($roleIds);
        $user->groups()->sync($groupIds);

        return redirect()->route('sso.users.index')
            ->with('success', "User {$user->name} created successfully.");
    }

    /**
     * Update an existing SSO user account and its roles/groups.
     */
    public function update(UpdateSsoUserRequest $request, User $user): RedirectResponse
    {
        $firstName = $request->string('first_name')->trim()->toString();
        $lastName = $request->string('last_name')->trim()->toString();
        $fullName = trim($firstName.' '.$lastName);

        $attributes = [
            'name' => $fullName,
            'first_name' => $firstName,
            'last_name' => $lastName !== '' ? $lastName : null,
            'username' => $this->nullableTrim($request->string('username')->toString()),
            'email' => $request->string('email')->trim()->toString(),
            'work_email' => $this->nullableTrim($request->string('work_email')->toString()),
            'mobile_phone' => $this->nullableTrim($request->string('mobile_phone')->toString()),
            'birthdate' => $this->nullableTrim($request->string('birthdate')->toString()),
            'image_url' => $this->nullableTrim($request->string('image_url')->toString()),
            'is_locked' => $request->boolean('is_locked', $user->is_locked),
        ];

        $password = $request->string('password')->toString();

        if ($password !== '') {
            $attributes['password'] = $password;
        }

        $user->update($attributes);

        if ($request->has('role_ids')) {
            /** @var array<int, int> $roleIds */
            $roleIds = $request->validated('role_ids', []);
            $user->roles()->sync($roleIds);
        }

        if ($request->has('group_ids')) {
            /** @var array<int, int> $groupIds */
            $groupIds = $request->validated('group_ids', []);
            $user->groups()->sync($groupIds);
        }

        return $this->redirectAfterMutation($request, $user)
            ->with('success', "User {$user->name} updated successfully.");
    }

    /**
     * Toggle the locked status of an SSO user.
     */
    public function toggleLock(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()?->id) {
            return $this->redirectAfterMutation($request, $user)
                ->with('error', 'You cannot lock your own account.');
        }

        $nextLocked = ! $user->is_locked;
        $user->update(['is_locked' => $nextLocked]);

        if ($nextLocked) {
            $user->tokens()->where('revoked', false)->update(['revoked' => true]);
        }

        return $this->redirectAfterMutation($request, $user)
            ->with('success', $nextLocked ? "User {$user->name} locked." : "User {$user->name} unlocked.");
    }

    /**
     * Revoke all active SSO OAuth2 tokens for a user (force logout).
     */
    public function revokeTokens(User $user): RedirectResponse
    {
        $user->tokens()->where('revoked', false)->update(['revoked' => true]);

        return redirect()->route('sso.users.index')
            ->with('success', "Revoked active SSO sessions for {$user->name}.");
    }

    /**
     * Switch the current authenticated web session to another SSO user (impersonate).
     */
    public function impersonate(Request $request, User $user): RedirectResponse
    {
        $currentUser = $request->user();

        if ($currentUser !== null && $user->id === $currentUser->id) {
            return redirect()->route('sso.users.index')
                ->with('error', 'You are already signed in as this user.');
        }

        if ($user->is_locked) {
            return redirect()->route('sso.users.index')
                ->with('error', 'Cannot sign in as a locked user.');
        }

        if ($currentUser !== null && ! $request->session()->has('impersonator_id')) {
            $request->session()->put('impersonator_id', $currentUser->id);
        }

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return redirect()->route('sso.portal.index')
            ->with('success', "Now signed in as {$user->name}.");
    }

    /**
     * Return from impersonation back to the original administrator session.
     */
    public function stopImpersonating(Request $request): RedirectResponse
    {
        $impersonatorId = $request->session()->pull('impersonator_id');

        if ($impersonatorId === null) {
            return redirect()->route('sso.users.index');
        }

        $originalUser = User::query()->find($impersonatorId);

        if ($originalUser === null) {
            return redirect()->route('sso.users.index')
                ->with('error', 'Original user account not found.');
        }

        Auth::guard('web')->login($originalUser);
        $request->session()->regenerate();

        return redirect()->route('sso.users.index')
            ->with('success', "Returned to {$originalUser->name}.");
    }

    /**
     * Delete an SSO user account.
     */
    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()?->id) {
            return redirect()->route('sso.users.index')
                ->with('error', 'You cannot delete your own account.');
        }

        $user->tokens()->update(['revoked' => true]);
        $user->delete();

        return redirect()->route('sso.users.index')
            ->with('success', 'User deleted successfully.');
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
     * Redirect back to the user detail page when mutated from it, otherwise to the users index.
     */
    protected function redirectAfterMutation(Request $request, User $user): RedirectResponse
    {
        $referer = (string) $request->headers->get('referer', '');

        if (str_contains($referer, '/sso/users/'.$user->id)) {
            return redirect()->route('sso.users.show', $user);
        }

        return redirect()->route('sso.users.index');
    }
}
