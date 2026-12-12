<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\Role;
use App\Models\SsoLoginLog;
use App\Models\SsoUserRegistration;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Passport\Token;

class SsoUserDetailController extends Controller
{
    /**
     * Display the SSO User Detail view (Overview, Registrations, Groups).
     */
    public function show(Request $request, User $user): Response
    {
        $perPage = $request->integer('per_page', 10);

        if (! in_array($perPage, [10, 25, 50, 100], true)) {
            $perPage = 10;
        }

        $user->load([
            'roles:id,oauth_client_id,name,slug',
            'groups' => fn ($query) => $query->orderBy('name'),
        ]);

        /** @var SsoLoginLog|null $lastSuccessfulLog */
        $lastSuccessfulLog = $user->loginLogs()
            ->where('status', 'SUCCESS')
            ->latest('created_at')
            ->first();

        $logPaginator = $user->loginLogs()
            ->with('oauthClient:id,name')
            ->latest('created_at')
            ->paginate($perPage)
            ->withQueryString();

        $loginLogs = [
            'data' => collect($logPaginator->items())->map(fn (SsoLoginLog $log): array => [
                'id' => $log->id,
                'application' => $log->oauthClient->name ?? $log->application_name ?? '-',
                'login_time' => $log->created_at?->toIso8601String(),
                'ip_address' => $log->ip_address ?? '-',
                'status' => $log->status,
                'user_agent' => $log->user_agent ?? '-',
            ])->values()->all(),
            'current_page' => $logPaginator->currentPage(),
            'last_page' => $logPaginator->lastPage(),
            'per_page' => $logPaginator->perPage(),
            'total' => $logPaginator->total(),
            'from' => $logPaginator->firstItem() ?? 0,
            'to' => $logPaginator->lastItem() ?? 0,
        ];

        $sessions = $this->collectUserSessions($user);

        $registrations = SsoUserRegistration::query()
            ->where('user_id', $user->id)
            ->with('oauthClient:id,name')
            ->latest()
            ->get()
            ->map(function (SsoUserRegistration $registration) use ($user): array {
                $appRoles = $user->roles
                    ->where('oauth_client_id', $registration->oauth_client_id)
                    ->values();

                return [
                    'id' => $registration->id,
                    'uuid' => $registration->uuid,
                    'oauth_client_id' => $registration->oauth_client_id,
                    'application_name' => $registration->oauthClient->name ?? $registration->oauth_client_id,
                    'roles' => $appRoles->map(fn (Role $role): array => [
                        'id' => $role->id,
                        'name' => $role->name,
                        'slug' => $role->slug,
                    ])->all(),
                    'role_ids' => $appRoles->pluck('id')->all(),
                    'created_at' => $registration->created_at?->toIso8601String(),
                ];
            })
            ->values()
            ->all();

        $groupMemberships = $user->groups
            ->map(function (Group $group): array {
                /** @var object{uuid?: string|null, created_at?: Carbon|string|null}|null $pivot */
                $pivot = $group->getRelation('pivot');
                $memberUuid = $pivot !== null && isset($pivot->uuid) && $pivot->uuid !== ''
                    ? $pivot->uuid
                    : ($group->uuid ?? (string) $group->id);

                $createdAt = null;

                if ($pivot !== null && isset($pivot->created_at)) {
                    $raw = $pivot->created_at;
                    $createdAt = $raw instanceof \DateTimeInterface
                        ? Carbon::instance($raw)->toIso8601String()
                        : Carbon::parse($raw)->toIso8601String();
                }

                return [
                    'id' => $group->id,
                    'name' => $group->name,
                    'slug' => $group->slug,
                    'member_id' => $memberUuid,
                    'created_at' => $createdAt ?? $group->created_at?->toIso8601String(),
                ];
            })
            ->values()
            ->all();

        $applications = OAuthClient::query()
            ->with(['roles' => fn ($query) => $query->orderBy('name')])
            ->orderBy('name')
            ->get(['id', 'name'])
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

        $availableGroups = Group::query()
            ->orderBy('name')
            ->get(['id', 'name', 'slug'])
            ->map(fn (Group $group): array => [
                'id' => $group->id,
                'name' => $group->name,
                'slug' => $group->slug,
            ])
            ->values()
            ->all();

        $allRoles = Role::query()
            ->orderBy('name')
            ->get(['id', 'name', 'slug'])
            ->map(fn (Role $role): array => [
                'id' => $role->id,
                'name' => $role->name,
                'slug' => $role->slug,
            ])
            ->values()
            ->all();

        return Inertia::render('sso/users/show', [
            'user' => [
                'id' => $user->id,
                'uuid' => $user->uuid ?? (string) $user->id,
                'name' => $user->name,
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'email' => $user->email,
                'email_verified' => $user->email_verified_at !== null,
                'work_email' => $user->work_email,
                'mobile_phone' => $user->mobile_phone,
                'birthdate' => $user->birthdate?->toDateString(),
                'username' => $user->username,
                'image_url' => $user->image_url,
                'is_locked' => $user->is_locked,
                'require_password_change' => $user->require_password_change,
                'created_at' => $user->created_at?->toIso8601String(),
                'last_login_at' => $lastSuccessfulLog?->created_at?->toIso8601String(),
                'role_ids' => $user->roles->pluck('id')->values()->all(),
                'group_ids' => $user->groups->pluck('id')->values()->all(),
            ],
            'sessions' => $sessions,
            'loginLogs' => $loginLogs,
            'logFilters' => [
                'per_page' => $perPage,
            ],
            'registrations' => $registrations,
            'groupMemberships' => $groupMemberships,
            'applications' => $applications,
            'availableGroups' => $availableGroups,
            'allRoles' => $allRoles,
        ]);
    }

    /**
     * Toggle the require_password_change flag for the user.
     */
    public function toggleRequirePasswordChange(User $user): RedirectResponse
    {
        $next = ! $user->require_password_change;
        $user->update(['require_password_change' => $next]);

        return redirect()->route('sso.users.show', $user)
            ->with('success', $next ? 'Password change requirement enabled.' : 'Password change requirement cleared.');
    }

    /**
     * Revoke a single active token or web session for the user.
     */
    public function destroySession(User $user, string $sessionId): RedirectResponse
    {
        if (str_starts_with($sessionId, 'token:')) {
            $tokenId = substr($sessionId, 6);
            $user->tokens()->where('id', $tokenId)->update(['revoked' => true]);
        } elseif (str_starts_with($sessionId, 'web:') && Schema::hasTable('sessions')) {
            $webSessionId = substr($sessionId, 4);
            DB::table('sessions')
                ->where('user_id', $user->id)
                ->where('id', $webSessionId)
                ->delete();
        }

        return redirect()->route('sso.users.show', $user)
            ->with('success', 'Session terminated.');
    }

    /**
     * Revoke all active OAuth tokens and web sessions for the user.
     */
    public function destroyAllSessions(User $user): RedirectResponse
    {
        $user->tokens()->where('revoked', false)->update(['revoked' => true]);

        if (Schema::hasTable('sessions')) {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        return redirect()->route('sso.users.show', $user)
            ->with('success', 'All user sessions deleted.');
    }

    /**
     * Register a user to an SSO application and assign roles for that application.
     */
    public function storeRegistration(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'oauth_client_id' => ['required', 'string', 'exists:oauth_clients,id'],
            'role_ids' => ['array'],
            'role_ids.*' => [
                'integer',
                Rule::exists('roles', 'id')->where('oauth_client_id', $request->string('oauth_client_id')->toString()),
            ],
        ]);

        $clientId = $validated['oauth_client_id'];

        SsoUserRegistration::query()->firstOrCreate([
            'user_id' => $user->id,
            'oauth_client_id' => $clientId,
        ]);

        /** @var array<int, int> $selectedRoleIds */
        $selectedRoleIds = $validated['role_ids'] ?? [];
        $this->syncRolesForClient($user, $clientId, $selectedRoleIds);

        return redirect()->route('sso.users.show', $user)
            ->with('success', 'Application registration saved.');
    }

    /**
     * Update roles assigned to an existing user-application registration.
     */
    public function updateRegistration(Request $request, User $user, SsoUserRegistration $registration): RedirectResponse
    {
        abort_unless($registration->user_id === $user->id, 404);

        $validated = $request->validate([
            'role_ids' => ['present', 'array'],
            'role_ids.*' => [
                'integer',
                Rule::exists('roles', 'id')->where('oauth_client_id', $registration->oauth_client_id),
            ],
        ]);

        /** @var array<int, int> $selectedRoleIds */
        $selectedRoleIds = $validated['role_ids'];
        $this->syncRolesForClient($user, $registration->oauth_client_id, $selectedRoleIds);

        return redirect()->route('sso.users.show', $user)
            ->with('success', 'Registration roles updated.');
    }

    /**
     * Remove an application registration and its associated roles for the user.
     */
    public function destroyRegistration(User $user, SsoUserRegistration $registration): RedirectResponse
    {
        abort_unless($registration->user_id === $user->id, 404);

        $this->syncRolesForClient($user, $registration->oauth_client_id, []);
        $registration->delete();

        return redirect()->route('sso.users.show', $user)
            ->with('success', 'Application registration removed.');
    }

    /**
     * Add a group membership to the user with a UUIDv7 pivot identifier.
     */
    public function storeGroupMembership(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'group_id' => ['required', 'integer', 'exists:groups,id'],
        ]);

        $groupId = (int) $validated['group_id'];

        if (! $user->groups()->whereKey($groupId)->exists()) {
            $user->groups()->attach($groupId, [
                'uuid' => Str::uuid7()->toString(),
            ]);
        }

        return redirect()->route('sso.users.show', $user)
            ->with('success', 'Group membership added.');
    }

    /**
     * Remove a group membership from the user.
     */
    public function destroyGroupMembership(User $user, Group $group): RedirectResponse
    {
        $user->groups()->detach($group->id);

        return redirect()->route('sso.users.show', $user)
            ->with('success', 'Group membership removed.');
    }

    /**
     * Collect active Passport tokens and web sessions for display in the Sessions card.
     *
     * @return array<int, array{id: string, name: string, ip_address: string, last_active: string|null}>
     */
    protected function collectUserSessions(User $user): array
    {
        $logsByToken = $user->loginLogs()
            ->whereNotNull('token_id')
            ->get(['token_id', 'ip_address'])
            ->keyBy('token_id');

        $tokenSessions = $user->tokens()
            ->with('client:id,name')
            ->where('revoked', false)
            ->where('expires_at', '>', now())
            ->latest('updated_at')
            ->get()
            ->map(function (Token $token) use ($logsByToken): array {
                $tokenId = (string) $token->getKey();
                $log = $logsByToken->get($tokenId);

                return [
                    'id' => 'token:'.$tokenId,
                    'name' => $token->client->name ?? 'OAuth2 Client',
                    'ip_address' => $log !== null ? ($log->ip_address ?? '-') : '-',
                    'last_active' => ($token->updated_at ?? $token->created_at)?->toIso8601String(),
                ];
            })
            ->all();

        $webSessions = [];

        if (Schema::hasTable('sessions')) {
            $webSessions = DB::table('sessions')
                ->where('user_id', $user->id)
                ->orderByDesc('last_activity')
                ->get(['id', 'ip_address', 'last_activity'])
                ->map(fn (object $row): array => [
                    'id' => 'web:'.(string) $row->id,
                    'name' => 'Single Sign-On (Web)',
                    'ip_address' => is_string($row->ip_address) && $row->ip_address !== '' ? $row->ip_address : '-',
                    'last_active' => is_numeric($row->last_activity)
                        ? Carbon::createFromTimestamp((int) $row->last_activity)->toIso8601String()
                        : null,
                ])
                ->all();
        }

        return [...$webSessions, ...$tokenSessions];
    }

    /**
     * Replace only the user's roles that belong to the given OAuth client.
     *
     * @param  array<int, int>  $roleIds
     */
    protected function syncRolesForClient(User $user, string $clientId, array $roleIds): void
    {
        $clientRoleIds = Role::query()
            ->where('oauth_client_id', $clientId)
            ->pluck('id')
            ->all();

        if ($clientRoleIds !== []) {
            $user->roles()->detach($clientRoleIds);
        }

        if ($roleIds !== []) {
            $user->roles()->syncWithoutDetaching($roleIds);
        }
    }
}
