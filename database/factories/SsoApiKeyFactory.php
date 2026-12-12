<?php

namespace Database\Factories;

use App\Models\SsoApiKey;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<SsoApiKey>
 */
class SsoApiKeyFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $plainKey = SsoApiKey::generatePlainKey();

        return [
            'uuid' => Str::uuid7()->toString(),
            'name' => fake()->words(3, true),
            'key_hash' => SsoApiKey::hashKey($plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
            'provider' => null,
            'rate_limit' => 60,
            'allowed_ips' => ['0.0.0.0/0'],
            'permissions' => ['GET:/api/v1/api-keys'],
            'last_used_at' => null,
        ];
    }
}
