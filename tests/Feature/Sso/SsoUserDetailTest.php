<?php

namespace Tests\Feature\Sso;

use App\Models\Group;
use App\Models\Role;
use App\Models\SsoLoginLog;
use App\Models\SsoUserRegistration;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Passport\ClientRepository;
use Tests\TestCase;

class SsoUserDetailTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_detail_page_displays_info_sessions_logs_registrations_and_groups(): void
    {
        $admin = User::factory()->create();
        $target = User::factory()->create([
            'name' => 'FEBRIAN ALIF HERMAWAN',
            'first_name' => 'FEBRIAN ALIF',
            'last_name' => 'HERMAWAN',
            'username' => '21103041066',
        ]);

        $clientRepo = app(ClientRepository::class);
        $clientRepo->createPersonalAccessGrantClient('Personal Access Client', 'users');

        $tokenResult = $target->createToken('SIKADU');
        SsoLoginLog::factory()->create([
            'oauth_client_id' => null,
            'application_name' => 'Single Sign-On',
            'user_id' => $target->id,
            'status' => 'FAILURE',
        ]);

        $this->assertSame(2, SsoLoginLog::query()->where('user_id', $target->id)->count());
        $this->assertNotNull($tokenResult->token->id);

        $this->actingAs($admin)
            ->get(route('sso.users.show', $target))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sso/users/show')
                ->where('user.id', $target->id)
                ->where('user.username', '21103041066')
                ->where('user.require_password_change', false)
                ->has('sessions', 1)
                ->has('loginLogs.data', 2)
            );
    }

    public function test_user_detail_actions_password_change_sessions_registrations_and_memberships(): void
    {
        $admin = User::factory()->create();
        $target = User::factory()->create();

        $clientRepo = app(ClientRepository::class);
        $clientRepo->createPersonalAccessGrantClient('Personal Access Client', 'users');
        $appA = $clientRepo->createAuthorizationCodeGrantClient('SIKADU', ['https://sikadu.test/cb']);
        $appB = $clientRepo->createAuthorizationCodeGrantClient('Wisuda', ['https://wisuda.test/cb']);

        $roleA1 = Role::query()->create(['oauth_client_id' => (string) $appA->getKey(), 'name' => 'mahasiswa', 'slug' => 'mahasiswa']);
        $roleA2 = Role::query()->create(['oauth_client_id' => (string) $appA->getKey(), 'name' => 'akademik', 'slug' => 'akademik']);
        $roleB1 = Role::query()->create(['oauth_client_id' => (string) $appB->getKey(), 'name' => 'superadmin', 'slug' => 'superadmin']);
        $target->roles()->attach($roleB1);

        $group = Group::factory()->create(['name' => 'Alumni', 'slug' => 'alumni']);

        // Toggle require password change
        $this->actingAs($admin)
            ->post(route('sso.users.toggle-password-change', $target))
            ->assertRedirect(route('sso.users.show', $target));
        $this->assertTrue($target->fresh()?->require_password_change);

        // Create & delete sessions
        $t1 = $target->createToken('Session 1')->token;
        $t2 = $target->createToken('Session 2')->token;

        $this->actingAs($admin)
            ->delete(route('sso.users.sessions.destroy', [$target, 'token:'.$t1->id]))
            ->assertRedirect(route('sso.users.show', $target));
        $this->assertTrue((bool) $t1->fresh()?->revoked);
        $this->assertFalse((bool) $t2->fresh()?->revoked);

        $this->actingAs($admin)
            ->delete(route('sso.users.sessions.destroy-all', $target))
            ->assertRedirect(route('sso.users.show', $target));
        $this->assertTrue((bool) $t2->fresh()?->revoked);

        // Add, update, and remove registration (preserving roles on appB)
        $this->actingAs($admin)
            ->post(route('sso.users.registrations.store', $target), [
                'oauth_client_id' => (string) $appA->getKey(),
                'role_ids' => [$roleA1->id],
            ])
            ->assertRedirect(route('sso.users.show', $target));

        $registration = SsoUserRegistration::query()
            ->where('user_id', $target->id)
            ->where('oauth_client_id', (string) $appA->getKey())
            ->firstOrFail();

        $this->assertTrue(Str::isUuid($registration->uuid));
        $this->assertTrue($target->roles()->whereKey($roleA1->id)->exists());
        $this->assertTrue($target->roles()->whereKey($roleB1->id)->exists());

        $this->actingAs($admin)
            ->patch(route('sso.users.registrations.update', [$target, $registration]), [
                'role_ids' => [$roleA2->id],
            ])
            ->assertRedirect(route('sso.users.show', $target));

        $this->assertFalse($target->roles()->whereKey($roleA1->id)->exists());
        $this->assertTrue($target->roles()->whereKey($roleA2->id)->exists());
        $this->assertTrue($target->roles()->whereKey($roleB1->id)->exists());

        $this->actingAs($admin)
            ->delete(route('sso.users.registrations.destroy', [$target, $registration]))
            ->assertRedirect(route('sso.users.show', $target));

        $this->assertDatabaseMissing('sso_user_registrations', ['id' => $registration->id]);
        $this->assertFalse($target->roles()->whereKey($roleA2->id)->exists());
        $this->assertTrue($target->roles()->whereKey($roleB1->id)->exists());

        // Add and remove group membership
        $this->actingAs($admin)
            ->post(route('sso.users.memberships.store', $target), [
                'group_id' => $group->id,
            ])
            ->assertRedirect(route('sso.users.show', $target));

        $pivotUuid = $target->groups()->whereKey($group->id)->firstOrFail()->getRelation('pivot')->uuid;
        $this->assertTrue(Str::isUuid((string) $pivotUuid));

        $this->actingAs($admin)
            ->delete(route('sso.users.memberships.destroy', [$target, $group]))
            ->assertRedirect(route('sso.users.show', $target));

        $this->assertFalse($target->groups()->whereKey($group->id)->exists());
    }
}
