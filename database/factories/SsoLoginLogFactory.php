<?php

namespace Database\Factories;

use App\Models\OAuthClient;
use App\Models\SsoLoginLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<SsoLoginLog>
 */
class SsoLoginLogFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'oauth_client_id' => fn () => OAuthClient::query()->inRandomOrder()->value('id') ?? Str::uuid()->toString(),
            'user_id' => User::factory(),
            'token_id' => Str::random(40),
            'ip_address' => fake()->ipv4(),
            'user_agent' => fake()->userAgent(),
        ];
    }
}
