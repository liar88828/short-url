<?php

namespace Database\Factories;

use App\Models\FakerDefinition;
use App\Models\SchemaPayload;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FakerDefinition>
 */
class FakerDefinitionFactory extends Factory
{
    protected $model = FakerDefinition::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $fields = [
            ['key' => 'id', 'faker_method' => 'fake()->numberBetween(1, 1000)'],
            ['key' => 'name', 'faker_method' => 'fake()->name()'],
            ['key' => 'email', 'faker_method' => 'fake()->safeEmail()'],
        ];

        return [
            'schema_payload_id' => SchemaPayload::factory(),
            'label' => fake()->words(3, true),
            'faker_fields' => $fields,
            'php_code' => "[\n    'id' => fake()->numberBetween(1, 1000),\n    'name' => fake()->name(),\n    'email' => fake()->safeEmail(),\n]",
            'sample_output' => [
                ['id' => 1, 'name' => fake()->name(), 'email' => fake()->safeEmail()],
            ],
            'item_count' => 3,
            'is_array' => true,
        ];
    }

    /**
     * Single object output format state.
     */
    public function singleObject(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_array' => false,
            'item_count' => 1,
            'sample_output' => [
                'id' => 1,
                'name' => fake()->name(),
                'email' => fake()->safeEmail(),
            ],
        ]);
    }

    /**
     * Array list output format state with specified item count.
     */
    public function arrayList(int $count = 5): static
    {
        return $this->state(fn (array $attributes) => [
            'is_array' => true,
            'item_count' => $count,
        ]);
    }
}
