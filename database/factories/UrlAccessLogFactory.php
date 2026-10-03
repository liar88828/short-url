<?php

namespace Database\Factories;

use App\Models\UrlAccessLog;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<UrlAccessLog>
 */
class UrlAccessLogFactory extends Factory
{
    protected $model = UrlAccessLog::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'short_url' => fake()->slug(),
            'target_url' => fake()->url(),
            'request_path' => fake()->slug(2),
            'query_string' => null,
            'ip_address' => fake()->ipv4(),
            'user_agent' => fake()->userAgent(),
            'response_status' => 200,
            'response_payload' => null,
            'failure_reason' => null,
            'duration_ms' => fake()->numberBetween(10, 500),
            'schema_payload_id' => null,
            'accessed_at' => now(),
        ];
    }

    /**
     * Indicate that the log represents a failed response.
     */
    public function failed(int $status = 500, string $reason = 'Internal Server Error'): static
    {
        return $this->state(fn (array $attributes) => [
            'response_status' => $status,
            'failure_reason' => $reason,
        ]);
    }
}
