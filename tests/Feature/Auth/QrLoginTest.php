<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use App\Models\QrLoginSession;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use OpenSSLAsymmetricKey;
use Tests\TestCase;

class QrLoginTest extends TestCase
{
    use RefreshDatabase;

    private OpenSSLAsymmetricKey $privateKey;

    private string $certificatePem;

    private array $jwk;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();

        config()->set('services.firebase.project_id', 'gateauth-test');
        config()->set('services.firebase.project_number', '1234567890');
        config()->set('services.firebase.app_check_enabled', true);
        config()->set('services.firebase.recent_auth_max_age_seconds', 300);
        config()->set('services.firebase.qr_ttl_seconds', 180);

        $key = openssl_pkey_new([
            'private_key_bits' => 2048,
            'private_key_type' => OPENSSL_KEYTYPE_RSA,
        ]);
        $this->assertNotFalse($key);
        $this->privateKey = $key;

        $csr = openssl_csr_new(['commonName' => 'firebase-test'], $this->privateKey);
        $this->assertNotFalse($csr);
        $x509 = openssl_csr_sign($csr, null, $this->privateKey, 365);
        $this->assertNotFalse($x509);
        openssl_x509_export($x509, $certPem);
        $this->certificatePem = $certPem;

        $details = openssl_pkey_get_details($this->privateKey);
        $this->assertIsArray($details);
        $this->jwk = [
            'kty' => 'RSA',
            'use' => 'sig',
            'alg' => 'RS256',
            'kid' => 'test-key-1',
            'n' => $this->base64UrlEncode($details['rsa']['n']),
            'e' => $this->base64UrlEncode($details['rsa']['e']),
        ];

        Http::fake([
            'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com' => Http::response([
                'test-key-1' => $this->certificatePem,
            ]),
            'https://firebaseappcheck.googleapis.com/v1/jwks' => Http::response([
                'keys' => [$this->jwk],
            ]),
        ]);
    }

    public function test_web_can_create_qr_login_session_and_poll_status(): void
    {
        $response = $this->postJson(route('qr-login.session'), [], [
            'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['token', 'qr_svg', 'expires_at', 'ttl_seconds']);

        $token = (string) $response->json('token');

        $this->assertDatabaseHas('qr_login_sessions', [
            'token' => $token,
            'status' => QrLoginSession::STATUS_PENDING,
            'web_browser' => 'Chrome on Windows',
        ]);

        $this->getJson(route('qr-login.status', ['token' => $token]))
            ->assertOk()
            ->assertExactJson(['status' => QrLoginSession::STATUS_PENDING]);
    }

    public function test_flutter_can_link_firebase_uid_and_complete_qr_login_flow(): void
    {
        $user = User::factory()->create([
            'email' => 'operator@unwahas.test',
        ]);

        $sessionResponse = $this->postJson(route('qr-login.session'), [], [
            'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
        ]);
        $token = (string) $sessionResponse->json('token');

        $idToken = $this->makeFirebaseIdToken([
            'sub' => 'firebase-uid-123',
            'email' => 'operator@unwahas.test',
            'email_verified' => true,
            'auth_time' => time() - 10,
        ]);
        $appCheckToken = $this->makeAppCheckToken();

        $headers = [
            'Authorization' => "Bearer {$idToken}",
            'X-Firebase-AppCheck' => $appCheckToken,
            'X-Device-Id' => 'device-uuid-001',
        ];

        $this->postJson('/api/firebase/link', [], $headers)
            ->assertOk()
            ->assertJsonPath('linked', true)
            ->assertJsonPath('user.email', 'operator@unwahas.test');

        $this->assertSame('firebase-uid-123', $user->fresh()?->firebase_uid);

        $this->postJson('/api/qr-login/scan', ['token' => $token], $headers)
            ->assertOk()
            ->assertJsonPath('browser', 'Chrome on Windows');

        $this->postJson('/api/qr-login/approve', ['token' => $token], $headers)
            ->assertOk()
            ->assertExactJson(['approved' => true]);

        $this->getJson(route('qr-login.status', ['token' => $token]))
            ->assertOk()
            ->assertJsonPath('status', QrLoginSession::STATUS_APPROVED)
            ->assertJsonPath('redirect', '/dashboard');

        $this->assertAuthenticatedAs($user);

        $this->assertDatabaseHas('qr_login_sessions', [
            'token' => $token,
            'status' => QrLoginSession::STATUS_CONSUMED,
            'user_id' => $user->id,
            'device_id' => 'device-uuid-001',
        ]);
    }

    public function test_approve_rejects_stale_auth_time_requiring_reauthentication(): void
    {
        User::factory()->create([
            'email' => 'operator@unwahas.test',
            'firebase_uid' => 'firebase-uid-123',
        ]);

        $session = QrLoginSession::query()->create([
            'token' => 'stale-auth-token-123',
            'status' => QrLoginSession::STATUS_PENDING,
            'expires_at' => now()->addMinutes(3),
        ]);

        $staleIdToken = $this->makeFirebaseIdToken([
            'sub' => 'firebase-uid-123',
            'email' => 'operator@unwahas.test',
            'email_verified' => true,
            'auth_time' => time() - 3600,
        ]);

        $this->postJson('/api/qr-login/approve', ['token' => $session->token], [
            'Authorization' => "Bearer {$staleIdToken}",
            'X-Firebase-AppCheck' => $this->makeAppCheckToken(),
            'X-Device-Id' => 'device-uuid-001',
        ])->assertUnauthorized();
    }

    public function test_missing_app_check_or_device_id_is_rejected(): void
    {
        $idToken = $this->makeFirebaseIdToken([
            'sub' => 'firebase-uid-123',
            'email' => 'operator@unwahas.test',
            'email_verified' => true,
        ]);

        $this->postJson('/api/firebase/link', [], [
            'Authorization' => "Bearer {$idToken}",
            'X-Device-Id' => 'device-uuid-001',
        ])->assertUnauthorized();

        $this->postJson('/api/firebase/link', [], [
            'Authorization' => "Bearer {$idToken}",
            'X-Firebase-AppCheck' => $this->makeAppCheckToken(),
        ])->assertUnauthorized();
    }

    public function test_expired_qr_session_cannot_be_scanned_or_approved(): void
    {
        User::factory()->create([
            'firebase_uid' => 'firebase-uid-123',
        ]);

        $session = QrLoginSession::query()->create([
            'token' => 'expired-qr-token',
            'status' => QrLoginSession::STATUS_PENDING,
            'expires_at' => now()->subSecond(),
        ]);

        $headers = [
            'Authorization' => 'Bearer '.$this->makeFirebaseIdToken([
                'sub' => 'firebase-uid-123',
                'auth_time' => time(),
            ]),
            'X-Firebase-AppCheck' => $this->makeAppCheckToken(),
            'X-Device-Id' => 'device-uuid-001',
        ];

        $this->postJson('/api/qr-login/scan', ['token' => $session->token], $headers)
            ->assertUnprocessable();

        $this->postJson('/api/qr-login/approve', ['token' => $session->token], $headers)
            ->assertUnprocessable();

        $this->getJson(route('qr-login.status', ['token' => $session->token]))
            ->assertOk()
            ->assertExactJson(['status' => QrLoginSession::STATUS_EXPIRED]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    public function test_web_qr_generation_is_rate_limited_to_five_attempts_per_five_minutes(): void
    {
        foreach ([4, 3, 2, 1, 0] as $expectedRemaining) {
            $this->postJson(route('qr-login.session'))
                ->assertOk()
                ->assertJson([
                    'remaining' => $expectedRemaining,
                    'max_attempts' => 5,
                ]);
        }

        $limitedResponse = $this->postJson(route('qr-login.session'));
        $limitedResponse->assertStatus(429)
            ->assertJson([
                'remaining' => 0,
                'max_attempts' => 5,
            ]);
        $this->assertGreaterThan(0, (int) $limitedResponse->json('retry_after'));

        $this->travel(301)->seconds();

        $this->postJson(route('qr-login.session'))
            ->assertOk()
            ->assertJson([
                'remaining' => 4,
                'max_attempts' => 5,
            ]);
    }

    private function makeFirebaseIdToken(array $overrides = []): string
    {
        $now = time();

        return $this->signJwt(array_merge([
            'iss' => 'https://securetoken.google.com/gateauth-test',
            'aud' => 'gateauth-test',
            'auth_time' => $now,
            'iat' => $now,
            'exp' => $now + 3600,
            'sub' => 'firebase-uid-123',
            'email' => 'operator@unwahas.test',
            'email_verified' => true,
        ], $overrides));
    }

    private function makeAppCheckToken(): string
    {
        $now = time();

        return $this->signJwt([
            'iss' => 'https://firebaseappcheck.googleapis.com/1234567890',
            'aud' => ['projects/1234567890'],
            'iat' => $now,
            'exp' => $now + 3600,
            'sub' => '1:1234567890:android:test',
        ]);
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function signJwt(array $payload): string
    {
        $header = $this->base64UrlEncode((string) json_encode(['alg' => 'RS256', 'typ' => 'JWT', 'kid' => 'test-key-1']));
        $body = $this->base64UrlEncode((string) json_encode($payload));
        $signingInput = "{$header}.{$body}";

        openssl_sign($signingInput, $signature, $this->privateKey, OPENSSL_ALGO_SHA256);

        return "{$signingInput}.".$this->base64UrlEncode($signature);
    }

    private function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }
}
