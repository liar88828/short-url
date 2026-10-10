<?php

namespace App\Data\Validate;

use Spatie\LaravelData\Attributes\Validation\ArrayType;
use Spatie\LaravelData\Attributes\Validation\BooleanType;
use Spatie\LaravelData\Attributes\Validation\Exists;
use Spatie\LaravelData\Attributes\Validation\In;
use Spatie\LaravelData\Attributes\Validation\IntegerType;
use Spatie\LaravelData\Attributes\Validation\Max;
use Spatie\LaravelData\Attributes\Validation\Min;
use Spatie\LaravelData\Attributes\Validation\Nullable;
use Spatie\LaravelData\Attributes\Validation\StringType;
use Spatie\LaravelData\Data;

class FakerDefinitionData extends Data
{
    /**
     * @param  array<int, array{key: string, fakerMethod?: ?string, faker_method?: ?string}>  $faker_fields
     */
    public function __construct(
        #[Nullable, IntegerType, Exists('faker_definitions', 'id')]
        public ?int $id = null,

        #[Nullable, IntegerType]
        public ?int $item_short_id = null,

        #[Nullable, IntegerType, Exists('schema_payloads', 'id')]
        public ?int $schema_payload_id = null,

        #[Nullable, StringType, Max(255)]
        public ?string $label = null,

        #[Nullable, StringType, Max(255)]
        public ?string $sub_path = null,

        #[Nullable, StringType, In(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])]
        public ?string $http_method = 'GET',

        #[ArrayType, Min(1)]
        public array $faker_fields = [],

        #[Nullable, ArrayType]
        public ?array $target_arrays = null,

        #[Nullable, StringType]
        public ?string $php_code = null,

        #[Nullable]
        public mixed $sample_output = null,

        #[Nullable, IntegerType, Min(1), Max(500)]
        public ?int $item_count = 3,

        #[Nullable, BooleanType]
        public ?bool $is_array = true,
    ) {}
}
