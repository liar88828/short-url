<?php

namespace Database\Factories;

use App\Models\ItemShort;
use App\Models\SchemaPayload;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SchemaPayload>
 */
class SchemaPayloadFactory extends Factory
{
    protected $model = SchemaPayload::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'item_short_id' => ItemShort::factory(),
            'sub_path' => fake()->slug(2),
            'http_method' => 'GET',
            'response_schema' => ['type' => 'object', 'properties' => ['id' => ['type' => 'integer']]],
            'is_cache' => false,
            'validated_by' => null,
            'validated_at' => null,
            'label' => fake()->words(3, true),
            'notes' => null,
        ];
    }
}
