<?php

namespace Database\Factories;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ItemShort>
 */
class ItemShortFactory extends Factory
{
    protected $model = ItemShort::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'master_url_id' => MasterUrl::factory(),
            'short_name' => fake()->words(2, true),
            'short_url' => Str::slug(fake()->unique()->words(2, true)),
            'short_token' => Str::random(40),
            'allow_method' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
            'allow_endpoints' => null,
            'expired_at' => null,
        ];
    }

    /**
     * Indicate that the item is expired.
     */
    public function expired(): static
    {
        return $this->state(fn (array $attributes) => [
            'expired_at' => now()->subDay(),
        ]);
    }

    /**
     * Indicate that the item expires in the future.
     */
    public function expiresIn(int $hours): static
    {
        return $this->state(fn (array $attributes) => [
            'expired_at' => now()->addHours($hours),
        ]);
    }

    /**
     * Restrict allowed HTTP methods.
     *
     * @param  array<string>  $methods
     */
    public function onlyMethods(array $methods): static
    {
        return $this->state(fn (array $attributes) => [
            'allow_method' => $methods,
        ]);
    }

    /**
     * Restrict allowed sub-endpoints / paths.
     *
     * @param  array<string>  $endpoints
     */
    public function onlyEndpoints(array $endpoints): static
    {
        return $this->state(fn (array $attributes) => [
            'allow_endpoints' => $endpoints,
        ]);
    }
}
