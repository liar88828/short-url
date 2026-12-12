<?php

namespace App\Http\Requests\Sso;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class StoreSsoUserRequest extends FormRequest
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
        return [
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'work_email' => ['nullable', 'string', 'email', 'max:255', 'unique:users,work_email'],
            'username' => ['nullable', 'string', 'max:100', 'unique:users,username'],
            'mobile_phone' => ['nullable', 'string', 'max:30'],
            'password' => ['nullable', 'string', Password::default()],
            'birthdate' => ['nullable', 'date'],
            'first_name' => ['required', 'string', 'max:120'],
            'last_name' => ['nullable', 'string', 'max:120'],
            'image_url' => ['nullable', 'url', 'max:2048'],
            'role_ids' => ['array'],
            'role_ids.*' => ['integer', 'exists:roles,id'],
            'group_ids' => ['array'],
            'group_ids.*' => ['integer', 'exists:groups,id'],
        ];
    }
}
