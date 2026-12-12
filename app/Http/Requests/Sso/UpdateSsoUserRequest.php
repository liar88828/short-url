<?php

namespace App\Http\Requests\Sso;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UpdateSsoUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        /** @var User|null $targetUser */
        $targetUser = $this->route('user');

        return [
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($targetUser?->id)],
            'work_email' => ['nullable', 'string', 'email', 'max:255', Rule::unique('users', 'work_email')->ignore($targetUser?->id)],
            'username' => ['nullable', 'string', 'max:100', Rule::unique('users', 'username')->ignore($targetUser?->id)],
            'mobile_phone' => ['nullable', 'string', 'max:30'],
            'password' => ['nullable', 'string', Password::default()],
            'birthdate' => ['nullable', 'date'],
            'first_name' => ['required', 'string', 'max:120'],
            'last_name' => ['nullable', 'string', 'max:120'],
            'image_url' => ['nullable', 'url', 'max:2048'],
            'is_locked' => ['boolean'],
            'role_ids' => ['array'],
            'role_ids.*' => ['integer', 'exists:roles,id'],
            'group_ids' => ['array'],
            'group_ids.*' => ['integer', 'exists:groups,id'],
        ];
    }
}
