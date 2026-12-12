<?php

namespace Tests\Feature\Sso;

use App\Models\Group;
use App\Models\OAuthClient;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Passport\ClientRepository;
use Tests\TestCase;

class SsoManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_create_update_regenerate_and_delete_sso_client(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('sso.clients.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('sso/clients/index'));

        $storeResponse = $this->actingAs($user)->post(route('sso.clients.store'), [
            'name' => 'Portal App',
            'redirect_uris' => ['http://portal.test/auth/callback'],
            'confidential' => true,
            'skip_authorization' => true,
        ]);

        $storeResponse->assertRedirect(route('sso.clients.index'));
        $storeResponse->assertSessionHas('createdClient');

        /** @var array{id: string, name: string, secret: string, redirect_uri: string} $created */
        $created = session('createdClient');
        $this->assertTrue(Str::isUuid($created['id']));
        $this->assertNotEmpty($created['secret']);

        $client = OAuthClient::query()->findOrFail($created['id']);
        $this->assertSame('Portal App', $client->name);
        $this->assertTrue($client->skip_authorization);
        $this->assertSame(['http://portal.test/auth/callback'], $client->redirect_uris);

        $this->actingAs($user)->patch(route('sso.clients.update', $client), [
            'name' => 'Portal App Renamed',
            'redirect_uris' => ['http://portal.test/auth/callback', 'https://portal.prod/auth/callback'],
            'skip_authorization' => false,
            'revoked' => true,
        ])->assertRedirect(route('sso.clients.index'));

        $client->refresh();
        $this->assertSame('Portal App Renamed', $client->name);
        $this->assertFalse($client->skip_authorization);
        $this->assertTrue((bool) $client->revoked);

        $oldHashedSecret = $client->getRawOriginal('secret');

        $regenResponse = $this->actingAs($user)->post(route('sso.clients.regenerate-secret', $client));
        $regenResponse->assertRedirect(route('sso.clients.index'));
        $regenResponse->assertSessionHas('createdClient');

        $client->refresh();
        $this->assertNotSame($oldHashedSecret, $client->getRawOriginal('secret'));

        $this->actingAs($user)
            ->delete(route('sso.clients.destroy', $client))
            ->assertRedirect(route('sso.clients.index'));

        $this->assertDatabaseMissing('oauth_clients', ['id' => $client->getKey()]);
    }

    public function test_authenticated_user_can_manage_roles_groups_and_user_assignments(): void
    {
        $admin = User::factory()->create();
        $member = User::factory()->create();

        $this->actingAs($admin)
            ->get(route('sso.access-control.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('sso/access-control/index'));

        $this->actingAs($admin)->post(route('sso.roles.store'), [
            'name' => 'Super Admin',
            'slug' => '',
            'description' => 'Full access',
        ])->assertRedirect(route('sso.access-control.index'));

        $role = Role::query()->where('slug', 'super-admin')->firstOrFail();

        $this->actingAs($admin)->post(route('sso.groups.store'), [
            'name' => 'Platform Team',
            'slug' => 'platform',
            'description' => 'Core team',
        ])->assertRedirect(route('sso.access-control.index'));

        $group = Group::query()->where('slug', 'platform')->firstOrFail();

        $this->actingAs($admin)->put(route('sso.users.access.sync', $member), [
            'role_ids' => [$role->id],
            'group_ids' => [$group->id],
        ])->assertRedirect(route('sso.access-control.index'));

        $this->assertTrue($member->roles()->whereKey($role->id)->exists());
        $this->assertTrue($member->groups()->whereKey($group->id)->exists());

        $this->actingAs($admin)->patch(route('sso.roles.update', $role), [
            'name' => 'Administrator',
            'slug' => 'admin',
            'description' => 'Updated',
        ])->assertRedirect(route('sso.access-control.index'));

        $this->assertSame('admin', $role->fresh()?->slug);

        $this->actingAs($admin)->delete(route('sso.roles.destroy', $role))
            ->assertRedirect(route('sso.access-control.index'));
        $this->actingAs($admin)->delete(route('sso.groups.destroy', $group))
            ->assertRedirect(route('sso.access-control.index'));

        $this->assertDatabaseMissing('roles', ['id' => $role->id]);
        $this->assertDatabaseMissing('groups', ['id' => $group->id]);
    }

    public function test_application_creation_with_metadata_initial_roles_and_per_app_role_management(): void
    {
        $admin = User::factory()->create();

        $storeResponse = $this->actingAs($admin)->post(route('sso.clients.store'), [
            'name' => '@wisuda',
            'description' => 'wisuda',
            'confidential' => false,
            'require_registration' => false,
            'skip_authorization' => true,
            'redirect_url' => 'http://wisuda-unwahas.test/auth/callback',
            'origin_url' => 'http://wisuda-unwahas.test',
            'logout_url' => 'http://wisuda-unwahas.test/auth/logout',
            'redirect_path' => 'auth/redirect',
            'roles' => [
                ['name' => 'kaprodi', 'description' => 'Kepala Prodi'],
                ['name' => 'superadmin', 'description' => ''],
                ['name' => 'mahasiswa', 'description' => ''],
            ],
        ]);

        $storeResponse->assertRedirect(route('sso.clients.index'));

        /** @var array{id: string, secret: string} $created */
        $created = session('createdClient');
        $client = OAuthClient::query()->findOrFail($created['id']);

        $this->assertFalse($client->confidential());
        $this->assertNotEmpty($created['secret']);
        $this->assertSame('wisuda', $client->description);
        $this->assertSame($created['secret'], $client->encrypted_secret);
        $this->assertSame('http://wisuda-unwahas.test', $client->origin_url);
        $this->assertSame('auth/redirect', $client->redirect_path);
        $this->assertSame(3, $client->roles()->count());

        $this->actingAs($admin)
            ->get(route('sso.clients.index', ['search' => '@wisuda']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sso/clients/index')
                ->has('clients.data', 1)
                ->where('clients.data.0.name', '@wisuda')
                ->where('clients.data.0.client_secret', $created['secret'])
                ->where('clients.data.0.roles_count', 3)
            );

        $this->actingAs($admin)
            ->get(route('sso.clients.roles.index', $client))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sso/clients/roles')
                ->where('client.name', '@wisuda')
                ->has('roles.data', 3)
            );

        $this->actingAs($admin)
            ->post(route('sso.clients.roles.store', $client), [
                'name' => 'dekan',
                'slug' => '',
                'description' => 'Dekan Fakultas',
            ])
            ->assertRedirect(route('sso.clients.roles.index', $client));

        $dekanRole = $client->roles()->where('slug', 'dekan')->firstOrFail();
        $this->assertTrue(Str::isUuid((string) $dekanRole->uuid));

        $this->actingAs($admin)
            ->patch(route('sso.clients.roles.update', [$client, $dekanRole]), [
                'name' => 'dekan',
                'slug' => 'dekan',
                'description' => 'Updated Dekan',
            ])
            ->assertRedirect(route('sso.clients.roles.index', $client));

        $this->assertSame('Updated Dekan', $dekanRole->fresh()?->description);

        $this->actingAs($admin)
            ->delete(route('sso.clients.roles.destroy', [$client, $dekanRole]))
            ->assertRedirect(route('sso.clients.roles.index', $client));

        $this->assertDatabaseMissing('roles', ['id' => $dekanRole->id]);

        $this->actingAs($admin)
            ->post(route('sso.clients.toggle-revoke', $client))
            ->assertRedirect(route('sso.clients.index'));

        $this->assertTrue((bool) $client->fresh()?->revoked);
    }

    public function test_sso_groups_management_with_application_roles(): void
    {
        $admin = User::factory()->create();

        $app = app(ClientRepository::class)->createAuthorizationCodeGrantClient(
            name: 'Sicantik Baru',
            redirectUris: ['http://sicantik.test/auth/callback'],
            confidential: true,
        );

        $keuanganRole = Role::query()->create([
            'oauth_client_id' => (string) $app->getKey(),
            'name' => 'keuangan',
            'slug' => 'keuangan',
        ]);
        $spiRole = Role::query()->create([
            'oauth_client_id' => (string) $app->getKey(),
            'name' => 'spi',
            'slug' => 'spi',
        ]);

        $this->actingAs($admin)
            ->post(route('sso.groups.manage.store'), [
                'name' => 'Sicantik Keuangan',
                'role_ids' => [$keuanganRole->id],
            ])
            ->assertRedirect(route('sso.groups.index'));

        $group = Group::query()->where('name', 'Sicantik Keuangan')->firstOrFail();
        $this->assertTrue(Str::isUuid((string) $group->uuid));
        $this->assertTrue($group->roles()->whereKey($keuanganRole->id)->exists());

        $this->actingAs($admin)
            ->get(route('sso.groups.index', ['search' => 'Sicantik']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sso/groups/index')
                ->has('groups.data', 1)
                ->where('groups.data.0.name', 'Sicantik Keuangan')
                ->where('groups.data.0.application_roles.0.client_name', 'Sicantik Baru')
                ->where('groups.data.0.application_roles.0.roles.0.slug', 'keuangan')
            );

        $this->actingAs($admin)
            ->patch(route('sso.groups.manage.update', $group), [
                'name' => 'Sicantik SPI',
                'role_ids' => [$spiRole->id],
            ])
            ->assertRedirect(route('sso.groups.index'));

        $group->refresh();
        $this->assertSame('Sicantik SPI', $group->name);
        $this->assertFalse($group->roles()->whereKey($keuanganRole->id)->exists());
        $this->assertTrue($group->roles()->whereKey($spiRole->id)->exists());

        $this->actingAs($admin)
            ->delete(route('sso.groups.manage.destroy', $group))
            ->assertRedirect(route('sso.groups.index'));

        $this->assertDatabaseMissing('groups', ['id' => $group->id]);
    }
}
