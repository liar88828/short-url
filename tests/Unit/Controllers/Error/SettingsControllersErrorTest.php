<?php

namespace Tests\Unit\Controllers\Error;

use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use App\Http\Requests\Settings\PasswordUpdateRequest;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Http\Requests\Settings\TwoFactorAuthenticationRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Response as InertiaResponse;
use Tests\TestCase;

class SettingsControllersErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_profile_controller_handles_email_reset_validation_error_and_destroy(): void
    {
        $user = User::factory()->create([
            'email' => 'old@example.com',
            'email_verified_at' => now(),
            'password' => Hash::make('Secret123!@#'),
        ]);

        $controller = new ProfileController;

        $editReq = Request::create('/settings/profile', 'GET');
        $editReq->setLaravelSession(app('session.store'));
        $editReq->setUserResolver(fn () => $user);
        $this->assertInstanceOf(InertiaResponse::class, $controller->edit($editReq));

        // Changing email resets email_verified_at to null
        $updateReq = ProfileUpdateRequest::create('/settings/profile', 'PATCH', [
            'name' => 'New Name',
            'email' => 'changed@example.com',
        ]);
        $updateReq->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->update($updateReq);
        $this->assertNull($user->fresh()->email_verified_at);

        // Wrong password triggers ValidationException before destroy
        $badDeleteReq = ProfileDeleteRequest::create('/settings/profile', 'DELETE', [
            'password' => 'wrong-password',
        ]);
        $badDeleteReq->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'));

        try {
            $badDeleteReq->validateResolved();
            $this->fail('Expected ValidationException for invalid password.');
        } catch (ValidationException) {
            $this->assertNotNull($user->fresh());
        }

        // Valid destroy logs out and deletes account
        Auth::guard('web')->login($user);
        $goodDeleteReq = ProfileDeleteRequest::create('/settings/profile', 'DELETE', [
            'password' => 'Secret123!@#',
        ]);
        $goodDeleteReq->setLaravelSession(app('session.store'));
        $goodDeleteReq->setUserResolver(fn () => $user)
            ->setContainer(app())
            ->setRedirector(app('redirect'))
            ->validateResolved();

        $controller->destroy($goodDeleteReq);
        $this->assertNull(User::query()->find($user->id));
    }

    public function test_security_controller_edit_and_rejects_wrong_current_password_or_updates(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('Current123!@#'),
        ]);

        $controller = new SecurityController;

        $editReq = TwoFactorAuthenticationRequest::create('/settings/security', 'GET');
        $editReq->setLaravelSession(app('session.store'));
        $editReq->setUserResolver(fn () => $user)
            ->setContainer(app())
            ->setRedirector(app('redirect'))
            ->validateResolved();

        $this->assertInstanceOf(InertiaResponse::class, $controller->edit($editReq));

        $badPwdReq = PasswordUpdateRequest::create('/settings/password', 'PUT', [
            'current_password' => 'not-matching',
            'password' => 'NewPassword123!@#',
            'password_confirmation' => 'NewPassword123!@#',
        ]);
        $badPwdReq->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'));

        try {
            $badPwdReq->validateResolved();
            $this->fail('Expected ValidationException for wrong current_password.');
        } catch (ValidationException) {
            $this->assertTrue(Hash::check('Current123!@#', $user->fresh()->password));
        }

        Auth::guard('web')->login($user);

        $goodPwdReq = PasswordUpdateRequest::create('/settings/password', 'PUT', [
            'current_password' => 'Current123!@#',
            'password' => 'NewPassword123!@#',
            'password_confirmation' => 'NewPassword123!@#',
        ]);
        $goodPwdReq->setUserResolver(fn () => $user)->setContainer(app())->setRedirector(app('redirect'))->validateResolved();
        $controller->update($goodPwdReq);
        $this->assertTrue(Hash::check('NewPassword123!@#', $user->fresh()->password));
    }
}
