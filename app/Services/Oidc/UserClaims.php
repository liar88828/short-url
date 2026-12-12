<?php

namespace App\Services\Oidc;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class UserClaims
{
    /**
     * Get the role slugs of a user, direct and inherited from groups, for an application.
     *
     * @return list<string>
     */
    public static function roles(User $user, ?string $clientId): array
    {
        $scopeToClient = function (Builder $query) use ($clientId): void {
            if ($clientId !== null) {
                $query->where(function (Builder $sub) use ($clientId): void {
                    $sub->whereNull('oauth_client_id')
                        ->orWhere('oauth_client_id', $clientId);
                });
            }
        };

        $directRoles = $user->roles()
            ->tap($scopeToClient)
            ->pluck('slug');

        $groupRoles = Role::query()
            ->whereHas('groups.users', fn (Builder $query) => $query->where('users.id', $user->id))
            ->tap($scopeToClient)
            ->pluck('slug');

        return $directRoles
            ->merge($groupRoles)
            ->unique()
            ->sort()
            ->values()
            ->all();
    }

    /**
     * Get the group slugs of a user.
     *
     * @return list<string>
     */
    public static function groups(User $user): array
    {
        return $user->groups()
            ->orderBy('slug')
            ->pluck('slug')
            ->values()
            ->all();
    }
}
