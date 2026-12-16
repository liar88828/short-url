<?php

namespace Tests\Feature\Sso;

use App\Models\Group;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SsoUserManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_search_and_paginate_sso_users(): void
    {
        $admin = User::factory()->create(['name' => 'Admin User', 'username' => 'admin01']);
        User::factory()->create([
            'name' => 'FEBRIAN ALIF HERMAWAN',
            'email' => 'febrianalifhermawan@gmail.com',
            'work_email' => 'febrian@unwahas.ac.id',
            'username' => '21103041066',
        ]);

        $this->actingAs($admin)
            ->get(route('sso.users.index', ['search' => '21103041066', 'per_page' => 10]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sso/users/index')
                ->where('filters.search', '21103041066')
                ->where('filters.per_page', 10)
                ->has('users.data', 1)
                ->where('users.data.0.username', '21103041066')
                ->where('users.data.0.work_email', 'febrian@unwahas.ac.id')
            );
    }

    public function test_authenticated_user_can_create_update_lock_revoke_and_delete_sso_user(): void
    {
        $admin = User::factory()->create();
        $role = Role::factory()->create(['name' => 'Mahasiswa', 'slug' => 'mahasiswa']);
        $group = Group::factory()->create(['name' => 'Teknik', 'slug' => 'teknik']);

        $this->actingAs($admin)
            ->post(route('sso.users.store'), [
                'email' => 'febrianalifhermawan@gmail.com',
                'work_email' => 'febrian@unwahas.ac.id',
                'username' => '21103041066',
                'mobile_phone' => '081234567890',
                'password' => '',
                'birthdate' => '2002-05-14',
                'first_name' => 'FEBRIAN ALIF',
                'last_name' => 'HERMAWAN',
                'image_url' => 'https://example.com/avatar.png',
                'role_ids' => [$role->id],
                'group_ids' => [$group->id],
            ])
            ->assertRedirect(route('sso.users.index'));

        $created = User::query()->where('username', '21103041066')->firstOrFail();
        $this->assertSame('FEBRIAN ALIF HERMAWAN', $created->name);
        $this->assertSame('FEBRIAN ALIF', $created->first_name);
        $this->assertSame('HERMAWAN', $created->last_name);
        $this->assertSame('081234567890', $created->mobile_phone);
        $this->assertSame('2002-05-14', $created->birthdate?->toDateString());
        $this->assertSame('https://example.com/avatar.png', $created->image_url);
        $this->assertSame('febrian@unwahas.ac.id', $created->work_email);
        $this->assertNotEmpty($created->password);
        $this->assertTrue($created->roles()->whereKey($role->id)->exists());
        $this->assertTrue($created->groups()->whereKey($group->id)->exists());

        $this->actingAs($admin)
            ->patch(route('sso.users.update', $created), [
                'email' => 'febrianalifhermawan@gmail.com',
                'work_email' => '',
                'username' => '21103041066',
                'mobile_phone' => '089999999999',
                'password' => '',
                'birthdate' => '2002-05-15',
                'first_name' => 'FEBRIAN',
                'last_name' => 'UPDATED',
                'image_url' => '',
                'is_locked' => false,
                'role_ids' => [],
                'group_ids' => [$group->id],
            ])
            ->assertRedirect(route('sso.users.index'));

        $created->refresh();
        $this->assertSame('FEBRIAN UPDATED', $created->name);
        $this->assertNull($created->work_email);
        $this->assertNull($created->image_url);
        $this->assertSame('089999999999', $created->mobile_phone);
        $this->assertFalse($created->roles()->exists());

        $this->actingAs($admin)
            ->post(route('sso.users.toggle-lock', $created))
            ->assertRedirect(route('sso.users.index'));

        $this->assertTrue($created->fresh()?->is_locked);

        $this->actingAs($admin)
            ->post(route('sso.users.revoke-tokens', $created))
            ->assertRedirect(route('sso.users.index'));

        $this->actingAs($admin)
            ->delete(route('sso.users.destroy', $created))
            ->assertRedirect(route('sso.users.index'));

        $this->assertDatabaseMissing('users', ['id' => $created->id]);
    }

    public function test_user_cannot_lock_or_delete_themselves(): void
    {
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->post(route('sso.users.toggle-lock', $admin))
            ->assertRedirect(route('sso.users.index'))
            ->assertSessionHas('error');

        $this->assertFalse($admin->fresh()?->is_locked);

        $this->actingAs($admin)
            ->delete(route('sso.users.destroy', $admin))
            ->assertRedirect(route('sso.users.index'))
            ->assertSessionHas('error');

        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_admin_can_impersonate_another_user_and_stop_impersonating(): void
    {
        $admin = User::factory()->create();
        $target = User::factory()->create(['is_locked' => false]);

        $this->actingAs($admin)
            ->post(route('sso.users.impersonate', $target))
            ->assertRedirect(route('sso.portal.index'))
            ->assertSessionHas('impersonator_id', $admin->id);

        $this->assertAuthenticatedAs($target);

        $this->post(route('sso.impersonate.stop'))
            ->assertRedirect(route('sso.users.index'))
            ->assertSessionMissing('impersonator_id');

        $this->assertAuthenticatedAs($admin);
    }
}
