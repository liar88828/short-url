<?php

namespace App\Data;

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

class SchemaPayloadData extends Data
{
    public function __construct(
        #[Nullable, IntegerType, Exists('schema_payloads', 'id')]
        public ?int $id = null,

        #[IntegerType, Exists('item_shorts', 'id')]
        public int $item_short_id = 0,

        #[Nullable, StringType]
        public ?string $sub_path = null,

        #[StringType, In(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])]
        public string $http_method = 'GET',

        #[Nullable, ArrayType]
        public ?array $response_schema = null,

        #[Nullable]
        public mixed $mock_response = null,

        #[Nullable, IntegerType, Min(100), Max(599)]
        public ?int $mock_status_code = 200,

        #[Nullable, BooleanType]
        public ?bool $is_mock_enabled = false,

        #[Nullable, BooleanType]
        public ?bool $use_faker = false,

        #[Nullable, BooleanType]
        public ?bool $is_cache = false,

        #[Nullable]
        public mixed $mock_faker = null,

        #[Nullable, IntegerType, Exists('faker_definitions', 'id')]
        public ?int $faker_definition_id = null,

        #[Nullable, BooleanType]
        public ?bool $is_validated = false,

        #[Nullable, BooleanType]
        public ?bool $validated_by_me = false,

        #[Nullable, StringType, Max(255)]
        public ?string $label = null,

        #[Nullable, StringType, Max(1000)]
        public ?string $notes = null,
    ) {}
}
