<?php

namespace Tests\Feature;

use App\Models\GlobalSetting;
use App\Models\SchemaPayload;
use App\Models\SsoApiKey;
use App\Models\UrlAccessLog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiV1SchemaRecordingTest extends TestCase
{
    use RefreshDatabase;

    public function test_successful_2xx_api_v1_response_saves_response_schema(): void
    {
        $plainKey = 'sk_test_schema_recording_12345';

        SsoApiKey::query()->create([
            'name' => 'Schema Recorder Key',
            'key_hash' => hash('sha256', $plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
            'rate_limit' => 100,
            'allowed_ips' => ['0.0.0.0/0'],
            'permissions' => ['GET:/api/v1/users'],
        ]);

        $this->withHeader('X-API-Key', $plainKey)
            ->getJson('/api/v1/users')
            ->assertOk();

        $schema = SchemaPayload::query()
            ->where('sub_path', 'users')
            ->where('http_method', 'GET')
            ->first();

        $this->assertNotNull($schema);
        $this->assertNotNull($schema->validated_at);
        $this->assertIsArray($schema->response_schema);
        $this->assertSame('object', $schema->response_schema['type'] ?? null);

        $log = UrlAccessLog::query()
            ->where('short_url', 'api-v1')
            ->where('request_path', 'api/v1/users')
            ->first();

        $this->assertNotNull($log);
        $this->assertSame(200, $log->response_status);
    }

    public function test_api_v1_get_responses_are_cached_when_enabled(): void
    {
        GlobalSetting::current()->update([
            'is_api_v1_cache_enabled' => true,
            'api_v1_cache_ttl_seconds' => 60,
        ]);

        $plainKey = 'sk_test_cache_12345';

        SsoApiKey::query()->create([
            'name' => 'Cache Key',
            'key_hash' => hash('sha256', $plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
            'rate_limit' => 100,
            'allowed_ips' => ['0.0.0.0/0'],
            'permissions' => ['GET:/api/v1/users'],
        ]);

        $this->withHeader('X-API-Key', $plainKey)
            ->getJson('/api/v1/users')
            ->assertOk()
            ->assertHeader('X-Cache', 'MISS');

        $logCountAfterMiss = UrlAccessLog::query()
            ->where('short_url', 'api-v1')
            ->where('request_path', 'api/v1/users')
            ->count();

        $this->withHeader('X-API-Key', $plainKey)
            ->getJson('/api/v1/users')
            ->assertOk()
            ->assertHeader('X-Cache', 'HIT');

        $this->assertSame(
            $logCountAfterMiss,
            UrlAccessLog::query()
                ->where('short_url', 'api-v1')
                ->where('request_path', 'api/v1/users')
                ->count(),
        );
    }

    public function test_api_v1_url_is_blocked_after_4xx_or_5xx_response(): void
    {
        GlobalSetting::current()->update([
            'is_api_v1_block_enabled' => true,
            'api_v1_block_max_errors' => 2,
            'api_v1_block_duration_seconds' => 300,
        ]);

        $this->withHeader('X-API-Key', 'invalid_key')
            ->getJson('/api/v1/users')
            ->assertStatus(401);

        $this->withHeader('X-API-Key', 'invalid_key')
            ->getJson('/api/v1/users')
            ->assertStatus(401);

        $this->withHeader('X-API-Key', 'invalid_key')
            ->getJson('/api/v1/users')
            ->assertStatus(403)
            ->assertJsonPath('message', 'This URL is temporarily blocked due to a previous 4xx/5xx error.');
    }
}
