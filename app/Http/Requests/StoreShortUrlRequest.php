<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreShortUrlRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'short_code' => ['required', 'string', 'max:100', 'unique:short_urls,short_code', 'regex:/^[a-zA-Z0-9_-]+$/'],
            'original_url' => ['required', 'url', 'max:2048'],
            'url_token' => ['required', 'string', 'max:255', 'unique:short_urls,url_token'],
            'api_token' => ['required', 'string', 'max:255'],
            'expired_at' => ['nullable', 'date', 'after:now'],
        ];
    }
}
