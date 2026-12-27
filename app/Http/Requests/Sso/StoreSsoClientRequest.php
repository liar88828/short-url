<?php

namespace App\Http\Requests\Sso;

use Illuminate\Foundation\Http\FormRequest;

class StoreSsoClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        $isBasicMode = $this->boolean('basic_mode');

        return [
            'basic_mode' => ['sometimes', 'boolean'],
            'from_portal' => ['sometimes', 'boolean'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:500'],
            'redirect_uris' => [$isBasicMode ? 'nullable' : 'required_without:redirect_url', 'array', ...($isBasicMode ? [] : ['min:1'])],
            'redirect_uris.*' => ['required', 'url', 'max:2048'],
            'redirect_url' => [$isBasicMode ? 'nullable' : 'required_without:redirect_uris', 'nullable', 'url', 'max:2048'],
            'origin_url' => ['nullable', 'url', 'max:2048'],
            'secondary_urls' => ['nullable', 'array'],
            'secondary_urls.*.url' => ['required', 'url', 'max:2048'],
            'secondary_urls.*.redirect_url' => ['nullable', 'url', 'max:2048'],
            'secondary_urls.*.active' => ['boolean'],
            'logout_url' => ['nullable', 'url', 'max:2048'],
            'redirect_path' => ['nullable', 'string', 'max:500'],
            'logo' => ['nullable', 'image', 'max:2048'],
            'confidential' => ['boolean'],
            'require_registration' => ['boolean'],
            'skip_authorization' => ['boolean'],
            'roles' => ['array'],
            'roles.*.name' => ['required', 'string', 'max:100'],
            'roles.*.description' => ['nullable', 'string', 'max:255'],
        ];
    }
}
