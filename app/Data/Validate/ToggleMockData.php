<?php

namespace App\Data\Validate;

use Spatie\LaravelData\Attributes\Validation\BooleanType;
use Spatie\LaravelData\Attributes\Validation\Nullable;
use Spatie\LaravelData\Data;

class ToggleMockData extends Data
{
    public function __construct(
        #[BooleanType]
        public bool $is_mock_enabled,

        #[Nullable]
        public mixed $mock_response = null,

        #[Nullable]
        #[BooleanType]
        public ?bool $use_faker = null,

        #[Nullable]
        #[BooleanType]
        public ?bool $is_cache = null,
    ) {}
}
