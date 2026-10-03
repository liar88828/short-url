<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateShortUrlRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $shortUrl = $this->route('short_url');

        return [
            'name' => ['required', 'string', 'max:255'],
            'short_code' => ['required', 'string', 'max:100', Rule::unique('short_urls', 'short_code')->ignore($shortUrl), 'regex:/^[a-zA-Z0-9_-]+$/'],
            'original_url' => ['required', 'url', 'max:2048'],
            'url_token' => ['required', 'string', 'max:255', Rule::unique('short_urls', 'url_token')->ignore($shortUrl)],
            'api_token' => ['required', 'string', 'max:255'],
            'expired_at' => ['nullable', 'date'],
        ];
    }
}
