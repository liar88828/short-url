<?php

namespace App\Services\Oidc;

use App\Models\User;
use DateTimeImmutable;
use Illuminate\Support\Facades\Cache;
use Laravel\Passport\Passport;
use Lcobucci\JWT\Configuration;
use Lcobucci\JWT\Signer\Key\InMemory;
use Lcobucci\JWT\Signer\Rsa\Sha256;
use League\OAuth2\Server\Entities\AccessTokenEntityInterface;
use League\OAuth2\Server\Entities\ScopeEntityInterface;
use League\OAuth2\Server\ResponseTypes\BearerTokenResponse;
use SensitiveParameter;

class IdTokenResponse extends BearerTokenResponse
{
    /**
     * Add the OpenID Connect id_token when the openid scope was granted.
     *
     * @return array<string, mixed>
     */
    protected function getExtraParams(#[SensitiveParameter] AccessTokenEntityInterface $accessToken): array
    {
        $scopes = array_map(
            fn (ScopeEntityInterface $scope): string => $scope->getIdentifier(),
            $accessToken->getScopes(),
        );

        $userId = $accessToken->getUserIdentifier();

        if (! in_array('openid', $scopes, true) || $userId === null || $userId === '') {
            return [];
        }

        $user = User::query()->find($userId);

        if (! $user instanceof User) {
            return [];
        }

        $clientId = $accessToken->getClient()->getIdentifier();
        $now = new DateTimeImmutable;

        $config = Configuration::forAsymmetricSigner(
            new Sha256,
            InMemory::file(Passport::keyPath('oauth-private.key')),
            InMemory::plainText(OidcKeys::publicKey()),
        );

        $builder = $config->builder()
            ->issuedBy(rtrim(url('/'), '/'))
            ->permittedFor($clientId)
            ->relatedTo((string) $user->getKey())
            ->issuedAt($now)
            ->canOnlyBeUsedAfter($now)
            ->expiresAt($now->modify('+1 hour'))
            ->withHeader('kid', OidcKeys::keyId())
            ->withClaim('name', $user->name)
            ->withClaim('email', $user->email)
            ->withClaim('preferred_username', $user->username ?? $user->email);

        if (in_array('roles', $scopes, true)) {
            $builder = $builder->withClaim('roles', UserClaims::roles($user, $clientId));
        }

        if (in_array('groups', $scopes, true)) {
            $builder = $builder->withClaim('groups', UserClaims::groups($user));
        }

        $nonce = Cache::pull(self::nonceCacheKey((string) $user->getKey(), $clientId));

        if (is_string($nonce) && $nonce !== '') {
            $builder = $builder->withClaim('nonce', $nonce);
        }

        return [
            'id_token' => $builder->getToken($config->signer(), $config->signingKey())->toString(),
        ];
    }

    /**
     * Cache key used to carry the authorization request nonce to the token response.
     */
    public static function nonceCacheKey(string $userId, string $clientId): string
    {
        return 'oidc_nonce:'.$userId.':'.$clientId;
    }
}
