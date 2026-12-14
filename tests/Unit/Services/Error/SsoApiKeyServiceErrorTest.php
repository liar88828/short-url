<?php

namespace Tests\Unit\Services\Error;

use App\Models\SsoApiKey;
use App\Services\SsoApiKeyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class SsoApiKeyServiceErrorTest extends TestCase
{
    use RefreshDatabase;

    private SsoApiKeyService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new SsoApiKeyService;
    }

    public function test_find_by_plain_key_returns_null_for_blank_or_unknown_key(): void
    {
        $plainKey = SsoApiKey::generatePlainKey();
        SsoApiKey::factory()->create([
            'key_hash' => SsoApiKey::hashKey($plainKey),
            'encrypted_key' => $plainKey,
            'key_last_chars' => substr($plainKey, -10),
        ]);

        $this->assertNull($this->service->findByPlainKey(''));
        $this->assertNull($this->service->findByPlainKey('   '));
        $this->assertNull($this->service->findByPlainKey('invalid-secret-key'));
    }

    public function test_is_ip_allowed_rejects_empty_allowlist_missing_ip_or_out_of_cidr(): void
    {
        $emptyKey = SsoApiKey::factory()->make(['allowed_ips' => []]);
        $this->assertFalse($this->service->isIpAllowed($emptyKey, '127.0.0.1'));

        $cidrKey = SsoApiKey::factory()->make(['allowed_ips' => ['10.20.0.0/16']]);
        $this->assertFalse($this->service->isIpAllowed($cidrKey, null));
        $this->assertFalse($this->service->isIpAllowed($cidrKey, ''));
        $this->assertFalse($this->service->isIpAllowed($cidrKey, '10.21.5.9'));
    }

    public function test_has_permission_rejects_malformed_wrong_method_or_unmatched_path(): void
    {
        $emptyPermsKey = SsoApiKey::factory()->make(['permissions' => []]);
        $this->assertFalse($this->service->hasPermission($emptyPermsKey, 'GET', '/api/v1/users'));

        $apiKey = SsoApiKey::factory()->make([
            'permissions' => [
                'malformed-permission-without-colon',
                'GET:/api/v1/users',
                'POST:/api/v1/users/{id}/roles',
            ],
        ]);

        $this->assertFalse($this->service->hasPermission($apiKey, 'DELETE', '/api/v1/users'));
        $this->assertFalse($this->service->hasPermission($apiKey, 'GET', '/api/v1/groups'));
        $this->assertFalse($this->service->hasPermission($apiKey, 'POST', '/api/v1/users/roles'));
    }

    public function test_consume_rate_limit_blocks_when_quota_is_exhausted(): void
    {
        $apiKey = SsoApiKey::factory()->create(['rate_limit' => 1]);
        RateLimiter::clear('sso-api-key:'.$apiKey->id);

        $this->service->consumeRateLimit($apiKey);
        $blocked = $this->service->consumeRateLimit($apiKey);

        $this->assertFalse($blocked['allowed']);
        $this->assertSame(1, $this->service->currentUsage($apiKey));
        $this->assertSame(0, $blocked['remaining']);
        $this->assertGreaterThanOrEqual(1, $blocked['retry_after']);
    }

    public function test_parse_lines_returns_empty_array_for_blank_input(): void
    {
        $this->assertSame([], $this->service->parseLines(" \r\n \n\t "));
    }
}
