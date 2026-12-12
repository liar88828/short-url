<?php

namespace App\Http\Requests\Sso;

class UpdateSsoApiKeyRequest extends StoreSsoApiKeyRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'regenerate_key' => ['boolean'],
        ];
    }
}
