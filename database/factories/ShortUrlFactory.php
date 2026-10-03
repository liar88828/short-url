<?php

namespace Database\Factories;

use App\Models\ShortUrl;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ShortUrl>
 */
class ShortUrlFactory extends Factory
{
    protected $model = ShortUrl::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->words(3, true),
            'short_code' => Str::random(8),
            'original_url' => fake()->url(),
            'url_token' => Str::random(40),
            'api_token' => Str::random(40),
            'expired_at' => null,
        ];
    }

    /**
     * Expired short URL state.
     */
    public function expired(): static
    {
        return $this->state(fn (array $attributes) => [
            'expired_at' => now()->subDay(),
        ]);
    }

    /**
     * Active short URL with a future expiry.
     */
    public function expiresIn(int $hours = 24): static
    {
        return $this->state(fn (array $attributes) => [
            'expired_at' => now()->addHours($hours),
        ]);
    }
}
