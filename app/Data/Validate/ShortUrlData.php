<?php

namespace App\Data\Validate;

use App\Models\ShortUrl;
use Illuminate\Validation\Rule;
use Spatie\LaravelData\Data;
use Spatie\LaravelData\Support\Validation\ValidationContext;

class ShortUrlData extends Data
{
    public function __construct(
        public string $name,
        public string $short_code,
        public string $original_url,
        public string $url_token,
        public string $api_token,
        public ?string $expired_at = null,
    ) {}

    /**
     * @return array<string, array<int, mixed>>
     */
    public static function rules(ValidationContext $context): array
    {
        $shortUrl = request()->route('short_url');
        $shortUrlId = $shortUrl instanceof ShortUrl ? $shortUrl->id : $shortUrl;

        return [
            'name' => ['required', 'string', 'max:255'],
            'short_code' => [
                'required',
                'string',
                'max:100',
                $shortUrlId
                    ? Rule::unique('short_urls', 'short_code')->ignore($shortUrlId)
                    : 'unique:short_urls,short_code',
                'regex:/^[a-zA-Z0-9_-]+$/',
            ],
            'original_url' => ['required', 'url', 'max:2048'],
            'url_token' => [
                'required',
                'string',
                'max:255',
                $shortUrlId
                    ? Rule::unique('short_urls', 'url_token')->ignore($shortUrlId)
                    : 'unique:short_urls,url_token',
            ],
            'api_token' => ['required', 'string', 'max:255'],
            'expired_at' => ['nullable', 'date', ...($shortUrlId ? [] : ['after:now'])],
        ];
    }
}
