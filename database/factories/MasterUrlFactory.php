<?php

namespace Database\Factories;

use App\Models\MasterUrl;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<MasterUrl>
 */
class MasterUrlFactory extends Factory
{
    protected $model = MasterUrl::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'original_name' => fake()->company().' API',
            'original_url' => fake()->url(),
            'original_token' => Str::random(40),
        ];
    }
}
