<?php

namespace App\Data\Validate;

use App\Models\ItemShort;
use Illuminate\Validation\Rule;
use Spatie\LaravelData\Data;
use Spatie\LaravelData\Support\Validation\ValidationContext;

class ItemShortData extends Data
{
    /**
     * @param  array<int, string>|null  $allow_method
     * @param  array<int, string>|null  $allow_endpoints
     */
    public function __construct(
        public int $master_url_id,
        public string $short_name,
        public string $short_url,
        public string $short_token,
        public ?array $allow_method = null,
        public ?array $allow_endpoints = null,
        public ?string $expired_at = null,
    ) {}

    /**
     * @return array<string, array<int, mixed>>
     */
    public static function rules(ValidationContext $context): array
    {
        $itemShort = request()->route('item_short');
        $itemShortId = $itemShort instanceof ItemShort ? $itemShort->id : $itemShort;

        return [
            'master_url_id' => ['required', 'exists:master_urls,id'],
            'short_name' => ['required', 'string', 'max:255'],
            'short_url' => [
                'required',
                'string',
                'max:100',
                $itemShortId
                    ? Rule::unique('item_shorts', 'short_url')->ignore($itemShortId)
                    : 'unique:item_shorts,short_url',
                'regex:/^[a-zA-Z0-9_-]+$/',
            ],
            'short_token' => [
                'required',
                'string',
                'max:255',
                $itemShortId
                    ? Rule::unique('item_shorts', 'short_token')->ignore($itemShortId)
                    : 'unique:item_shorts,short_token',
            ],
            'allow_method' => ['nullable', 'array'],
            'allow_method.*' => ['string', 'in:GET,POST,PUT,PATCH,DELETE'],
            'allow_endpoints' => ['nullable', 'array'],
            'allow_endpoints.*' => ['string', 'max:255'],
            'expired_at' => ['nullable', 'date', ...($itemShortId ? [] : ['after:now'])],
        ];
    }
}
