<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class FirebaseTokenVerifier
{
    private const string ID_TOKEN_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

    private const string APP_CHECK_JWKS_URL = 'https://firebaseappcheck.googleapis.com/v1/jwks';

    private const int CLOCK_SKEW_SECONDS = 60;

    /**
     * Verify a Firebase Auth ID token and return its decoded claims.
     *
     * @return array<string, mixed>
     */
    public function verifyIdToken(string $jwt): array
    {
        $projectId = (string) config('services.firebase.project_id', '');

        if ($projectId === '') {
            throw new RuntimeException('FIREBASE_PROJECT_ID is not configured.');
        }

        [$header, $payload, $signingInput, $signature] = $this->parseJwt($jwt);

        if (($header['alg'] ?? null) !== 'RS256' || ! is_string($header['kid'] ?? null) || $header['kid'] === '') {
            throw new RuntimeException('Invalid Firebase ID token header.');
        }

        $certs = $this->getIdTokenCertificates();
        $certPem = $certs[$header['kid']] ?? null;

        if (! is_string($certPem) || $certPem === '') {
            Cache::forget('firebase:id_token_certs');
            $certs = $this->getIdTokenCertificates();
            $certPem = $certs[$header['kid']] ?? null;
        }

        if (! is_string($certPem) || $certPem === '') {
            throw new RuntimeException('Unknown Firebase ID token key ID.');
        }

        $publicKey = openssl_pkey_get_public($certPem);

        if ($publicKey === false || openssl_verify($signingInput, $signature, $publicKey, OPENSSL_ALGO_SHA256) !== 1) {
            throw new RuntimeException('Invalid Firebase ID token signature.');
        }

        $now = time();
        $exp = (int) ($payload['exp'] ?? 0);
        $iat = (int) ($payload['iat'] ?? 0);
        $iss = (string) ($payload['iss'] ?? '');
        $aud = (string) ($payload['aud'] ?? '');
        $sub = (string) ($payload['sub'] ?? '');

        if ($exp <= $now - self::CLOCK_SKEW_SECONDS) {
            throw new RuntimeException('Firebase ID token has expired.');
        }

        if ($iat > $now + self::CLOCK_SKEW_SECONDS) {
            throw new RuntimeException('Firebase ID token issued-at time is in the future.');
        }

        if ($iss !== "https://securetoken.google.com/{$projectId}" || $aud !== $projectId) {
            throw new RuntimeException('Firebase ID token issuer or audience mismatch.');
        }

        if ($sub === '') {
            throw new RuntimeException('Firebase ID token missing subject.');
        }

        return $payload;
    }

    /**
     * Verify a Firebase App Check token and return its decoded claims.
     *
     * @return array<string, mixed>
     */
    public function verifyAppCheckToken(string $jwt): array
    {
        $projectNumber = (string) config('services.firebase.project_number', '');

        if ($projectNumber === '') {
            throw new RuntimeException('FIREBASE_PROJECT_NUMBER is not configured.');
        }

        [$header, $payload, $signingInput, $signature] = $this->parseJwt($jwt);

        if (($header['alg'] ?? null) !== 'RS256' || ! is_string($header['kid'] ?? null) || $header['kid'] === '') {
            throw new RuntimeException('Invalid App Check token header.');
        }

        $jwk = $this->findAppCheckJwk($header['kid']);

        if ($jwk === null) {
            Cache::forget('firebase:app_check_jwks');
            $jwk = $this->findAppCheckJwk($header['kid']);
        }

        if ($jwk === null) {
            throw new RuntimeException('Unknown App Check key ID.');
        }

        $pem = $this->rsaJwkToPem($jwk);
        $publicKey = openssl_pkey_get_public($pem);

        if ($publicKey === false || openssl_verify($signingInput, $signature, $publicKey, OPENSSL_ALGO_SHA256) !== 1) {
            throw new RuntimeException('Invalid App Check token signature.');
        }

        $now = time();
        $exp = (int) ($payload['exp'] ?? 0);
        $iss = (string) ($payload['iss'] ?? '');
        $aud = $payload['aud'] ?? [];
        $audiences = is_array($aud) ? $aud : [$aud];

        if ($exp <= $now - self::CLOCK_SKEW_SECONDS) {
            throw new RuntimeException('App Check token has expired.');
        }

        if ($iss !== "https://firebaseappcheck.googleapis.com/{$projectNumber}") {
            throw new RuntimeException('App Check token issuer mismatch.');
        }

        if (! in_array("projects/{$projectNumber}", $audiences, true)) {
            throw new RuntimeException('App Check token audience mismatch.');
        }

        return $payload;
    }

    /**
     * @return array{0: array<string, mixed>, 1: array<string, mixed>, 2: string, 3: string}
     */
    private function parseJwt(string $jwt): array
    {
        $parts = explode('.', $jwt);

        if (count($parts) !== 3) {
            throw new RuntimeException('Malformed JWT.');
        }

        [$encodedHeader, $encodedPayload, $encodedSignature] = $parts;

        $header = json_decode($this->base64UrlDecode($encodedHeader), true);
        $payload = json_decode($this->base64UrlDecode($encodedPayload), true);
        $signature = $this->base64UrlDecode($encodedSignature);

        if (! is_array($header) || ! is_array($payload) || $signature === '') {
            throw new RuntimeException('Invalid JWT encoding.');
        }

        return [$header, $payload, "{$encodedHeader}.{$encodedPayload}", $signature];
    }

    /**
     * @return array<string, string>
     */
    private function getIdTokenCertificates(): array
    {
        /** @var array<string, string> $certs */
        $certs = Cache::remember('firebase:id_token_certs', 3600, function (): array {
            $response = Http::timeout(10)->get(self::ID_TOKEN_CERTS_URL);

            if (! $response->successful()) {
                throw new RuntimeException('Unable to fetch Firebase public certificates.');
            }

            $json = $response->json();

            return is_array($json) ? $json : [];
        });

        return $certs;
    }

    /**
     * @return array<string, mixed>|null
     */
    private function findAppCheckJwk(string $kid): ?array
    {
        /** @var list<array<string, mixed>> $keys */
        $keys = Cache::remember('firebase:app_check_jwks', 3600, function (): array {
            $response = Http::timeout(10)->get(self::APP_CHECK_JWKS_URL);

            if (! $response->successful()) {
                throw new RuntimeException('Unable to fetch Firebase App Check JWKS.');
            }

            $keys = $response->json('keys');

            return is_array($keys) ? $keys : [];
        });

        foreach ($keys as $jwk) {
            if (($jwk['kid'] ?? null) === $kid) {
                return $jwk;
            }
        }

        return null;
    }

    /**
     * Convert an RSA JWK (n, e) into an X.509 SubjectPublicKeyInfo PEM.
     *
     * @param  array<string, mixed>  $jwk
     */
    private function rsaJwkToPem(array $jwk): string
    {
        if (! is_string($jwk['n'] ?? null) || ! is_string($jwk['e'] ?? null)) {
            throw new RuntimeException('Invalid RSA JWK.');
        }

        $modulus = $this->base64UrlDecode($jwk['n']);
        $exponent = $this->base64UrlDecode($jwk['e']);

        $modulus = $this->derUnsignedInteger($modulus);
        $exponent = $this->derUnsignedInteger($exponent);

        $rsaPublicKey = $this->derSequence($modulus.$exponent);
        $bitString = "\x03".$this->derLength(strlen($rsaPublicKey) + 1)."\x00".$rsaPublicKey;
        // OID 1.2.840.113549.1.1.1 (rsaEncryption) + NULL
        $algorithmIdentifier = "\x30\x0d\x06\x09\x2a\x86\x48\x86\xf7\x0d\x01\x01\x01\x05\x00";
        $subjectPublicKeyInfo = $this->derSequence($algorithmIdentifier.$bitString);

        return "-----BEGIN PUBLIC KEY-----\n".chunk_split(base64_encode($subjectPublicKeyInfo), 64, "\n")."-----END PUBLIC KEY-----\n";
    }

    private function derUnsignedInteger(string $bytes): string
    {
        if ($bytes !== '' && (ord($bytes[0]) & 0x80) !== 0) {
            $bytes = "\x00".$bytes;
        }

        return "\x02".$this->derLength(strlen($bytes)).$bytes;
    }

    private function derSequence(string $content): string
    {
        return "\x30".$this->derLength(strlen($content)).$content;
    }

    private function derLength(int $length): string
    {
        if ($length < 128) {
            return chr($length);
        }

        $encoded = ltrim(pack('N', $length), "\x00");

        return chr(0x80 | strlen($encoded)).$encoded;
    }

    private function base64UrlDecode(string $input): string
    {
        $remainder = strlen($input) % 4;

        if ($remainder > 0) {
            $input .= str_repeat('=', 4 - $remainder);
        }

        $decoded = base64_decode(strtr($input, '-_', '+/'), true);

        return $decoded === false ? '' : $decoded;
    }
}
