<?php

namespace App\Http\Requests\Sso;

use App\Models\OAuthClient;
use App\Models\Role;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpsertClientRoleRequest extends FormRequest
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
        /** @var OAuthClient|null $client */
        $client = $this->route('ssoClient');
        /** @var Role|null $role */
        $role = $this->route('role');
        $clientId = $client !== null ? (string) $client->getKey() : null;

        return [
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique('roles', 'name')
                    ->where('oauth_client_id', $clientId)
                    ->ignore($role?->id),
            ],
            'slug' => [
                'nullable',
                'string',
                'max:100',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('roles', 'slug')
                    ->where('oauth_client_id', $clientId)
                    ->ignore($role?->id),
            ],
            'description' => ['nullable', 'string', 'max:255'],
        ];
    }
}
