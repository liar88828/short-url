<?php

namespace App\Data\Validate;

use Spatie\LaravelData\Data;
use Spatie\LaravelData\Support\Validation\ValidationContext;

class UpdateGlobalSettingData extends Data
{
    public function __construct(
        public bool $is_log_enabled,
        public bool $is_cache_enabled,
        public int $cache_ttl_seconds = 600,
        public bool $is_api_v1_schema_enabled = true,
        public bool $is_api_v1_log_enabled = true,
        public bool $is_api_v1_cache_enabled = true,
        public int $api_v1_cache_ttl_seconds = 600,
        public bool $is_api_v1_block_enabled = true,
        public int $api_v1_block_max_errors = 1,
        public int $api_v1_block_duration_seconds = 300,
    ) {}

    /**
     * @return array<string, array<int, string>>
     */
    public static function rules(ValidationContext $context): array
    {
        return [
            'is_log_enabled' => ['required', 'boolean'],
            'is_cache_enabled' => ['required', 'boolean'],
            'cache_ttl_seconds' => ['required', 'integer', 'min:1', 'max:2592000'],
            'is_api_v1_schema_enabled' => ['sometimes', 'boolean'],
            'is_api_v1_log_enabled' => ['sometimes', 'boolean'],
            'is_api_v1_cache_enabled' => ['sometimes', 'boolean'],
            'api_v1_cache_ttl_seconds' => ['sometimes', 'integer', 'min:1', 'max:2592000'],
            'is_api_v1_block_enabled' => ['sometimes', 'boolean'],
            'api_v1_block_max_errors' => ['sometimes', 'integer', 'min:1', 'max:1000'],
            'api_v1_block_duration_seconds' => ['sometimes', 'integer', 'min:1', 'max:2592000'],
        ];
    }
}
