<?php

namespace Tests\Unit\Services;

use App\Models\SsoApiKey;
use App\Services\SsoApiKeyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class SsoApiKeyServiceTest extends TestCase
{
    use RefreshDatabase;

    private SsoApiKeyService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new SsoApiKeyService;
    }

    public function test_find_by_plain_key_resolves_trimmed_match(): void
    {
        $plainKey = SsoApiKey::generatePlainKey();
        $record = SsoApiKey::factory()->create([
            'key_hash' => SsoApiKey::hashKey($plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
        ]);

        $found = $this->service->findByPlainKey("  {$plainKey}  ");

        $this->assertNotNull($found);
        $this->assertSame($record->id, $found->id);
    }

    public function test_is_ip_allowed_validates_wildcards_and_matching_cidrs(): void
    {
        $wildcardKey = SsoApiKey::factory()->make(['allowed_ips' => ['0.0.0.0/0']]);
        $this->assertTrue($this->service->isIpAllowed($wildcardKey, null));
        $this->assertTrue($this->service->isIpAllowed($wildcardKey, '192.168.10.20'));

        $cidrKey = SsoApiKey::factory()->make(['allowed_ips' => ['10.20.0.0/16']]);
        $this->assertTrue($this->service->isIpAllowed($cidrKey, '10.20.5.9'));
    }

    public function test_has_permission_matches_methods_wildcards_and_parameters(): void
    {
        $apiKey = SsoApiKey::factory()->make([
            'permissions' => [
                'GET:/api/v1/users',
                'POST:/api/v1/users/{id}/roles',
                '*:/api/v1/health/*',
                'ANY:/api/v1/public/**',
            ],
        ]);

        $this->assertTrue($this->service->hasPermission($apiKey, 'get', 'api/v1/users'));
        $this->assertTrue($this->service->hasPermission($apiKey, 'POST', '/api/v1/users/42/roles'));
        $this->assertTrue($this->service->hasPermission($apiKey, 'PUT', '/api/v1/health/db'));
        $this->assertTrue($this->service->hasPermission($apiKey, 'PATCH', '/api/v1/public/a/b/c'));
    }

    public function test_current_usage_and_consume_rate_limit_track_allowed_requests(): void
    {
        $apiKey = SsoApiKey::factory()->create(['rate_limit' => 3]);
        RateLimiter::clear('sso-api-key:'.$apiKey->id);

        $this->assertSame(0, $this->service->currentUsage($apiKey));

        $first = $this->service->consumeRateLimit($apiKey);
        $this->assertTrue($first['allowed']);
        $this->assertSame(1, $first['used']);
        $this->assertSame(2, $first['remaining']);
        $this->assertSame(0, $first['retry_after']);
        $this->assertSame(1, $this->service->currentUsage($apiKey));
    }

    public function test_parse_lines_splits_trims_and_deduplicates(): void
    {
        $raw = "  127.0.0.1 \r\n\n 10.0.0.1 \n 127.0.0.1 \r\n  ";
        $parsed = $this->service->parseLines($raw);

        $this->assertSame(['127.0.0.1', '10.0.0.1'], $parsed);
    }
}
