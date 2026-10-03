<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreItemShortRequest extends FormRequest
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
            'master_url_id' => ['required', 'exists:master_urls,id'],
            'short_name' => ['required', 'string', 'max:255'],
            'short_url' => ['required', 'string', 'max:100', 'unique:item_shorts,short_url', 'regex:/^[a-zA-Z0-9_-]+$/'],
            'short_token' => ['required', 'string', 'max:255', 'unique:item_shorts,short_token'],
            'allow_method' => ['nullable', 'array'],
            'allow_method.*' => ['string', 'in:GET,POST,PUT,PATCH,DELETE'],
            'allow_endpoints' => ['nullable', 'array'],
            'allow_endpoints.*' => ['string', 'max:255'],
            'expired_at' => ['nullable', 'date', 'after:now'],
        ];
    }
}
