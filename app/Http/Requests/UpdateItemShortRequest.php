<?php

namespace App\Http\Requests;

use App\Models\ItemShort;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateItemShortRequest extends FormRequest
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
        /** @var ItemShort|null $itemShort */
        $itemShort = $this->route('item_short');
        $itemShortId = $itemShort instanceof ItemShort ? $itemShort->id : $itemShort;

        return [
            'master_url_id' => ['required', 'exists:master_urls,id'],
            'short_name' => ['required', 'string', 'max:255'],
            'short_url' => [
                'required',
                'string',
                'max:100',
                Rule::unique('item_shorts', 'short_url')->ignore($itemShortId),
                'regex:/^[a-zA-Z0-9_-]+$/',
            ],
            'short_token' => [
                'required',
                'string',
                'max:255',
                Rule::unique('item_shorts', 'short_token')->ignore($itemShortId),
            ],
            'allow_method' => ['nullable', 'array'],
            'allow_method.*' => ['string', 'in:GET,POST,PUT,PATCH,DELETE'],
            'allow_endpoints' => ['nullable', 'array'],
            'allow_endpoints.*' => ['string', 'max:255'],
            'expired_at' => ['nullable', 'date'],
        ];
    }
}
