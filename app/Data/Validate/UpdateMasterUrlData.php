<?php

namespace App\Data\Validate;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\Support\Validation\ValidationContext;

class UpdateMasterUrlData extends Data
{
    public function __construct(
        public string $original_name,
        public string $original_url,
        public string $original_token,
    ) {}

    /**
     * @return array<string, array<int, string>>
     */
    public static function rules(ValidationContext $context): array
    {
        return [
            'original_name' => ['required', 'string', 'max:255'],
            'original_url' => ['required', 'url', 'max:2048'],
            'original_token' => ['required', 'string', 'max:255'],
        ];
    }
}
