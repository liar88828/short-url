<?php

namespace App\Services\Oidc;

use Laravel\Passport\Passport;
use RuntimeException;

class OidcKeys
{
    /**
     * Get the PEM-encoded Passport public key.
     */
    public static function publicKey(): string
    {
        $contents = file_get_contents(Passport::keyPath('oauth-public.key'));

        if ($contents === false) {
            throw new RuntimeException('Unable to read the Passport public key.');
        }

        return $contents;
    }

    /**
     * Get a stable key identifier derived from the public key.
     */
    public static function keyId(): string
    {
        return substr(hash('sha256', self::publicKey()), 0, 16);
    }

    /**
     * Build the JSON Web Key Set for the Passport signing key.
     *
     * @return array{keys: list<array<string, string>>}
     */
    public static function jwks(): array
    {
        $resource = openssl_pkey_get_public(self::publicKey());
        $details = $resource === false ? false : openssl_pkey_get_details($resource);

        if ($details === false || ! isset($details['rsa'])) {
            throw new RuntimeException('The Passport public key is not a valid RSA key.');
        }

        return [
            'keys' => [[
                'kty' => 'RSA',
                'use' => 'sig',
                'alg' => 'RS256',
                'kid' => self::keyId(),
                'n' => self::base64Url($details['rsa']['n']),
                'e' => self::base64Url($details['rsa']['e']),
            ]],
        ];
    }

    private static function base64Url(string $value): string
    {
        return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
    }
}
