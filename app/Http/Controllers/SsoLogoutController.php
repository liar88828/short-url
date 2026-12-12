<?php

namespace App\Http\Controllers;

use App\Models\OAuthClient;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class SsoLogoutController extends Controller
{
    /**
     * Log out the SSO session and redirect back to a registered client origin.
     */
    public function __invoke(Request $request): RedirectResponse
    {
        $user = Auth::guard('web')->user();

        if ($user instanceof User) {
            $user->tokens()->where('revoked', false)->update(['revoked' => true]);
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        $redirectUri = $request->string('redirect_uri')->trim()->toString();

        if ($redirectUri !== '' && $this->isAllowedRedirectUri($redirectUri)) {
            return redirect()->away($redirectUri);
        }

        return redirect('/');
    }

    /**
     * Determine whether the redirect URI's origin belongs to this app or an active OAuth client.
     */
    protected function isAllowedRedirectUri(string $redirectUri): bool
    {
        $targetOrigin = $this->extractOrigin($redirectUri);

        if ($targetOrigin === null) {
            return false;
        }

        $appOrigin = $this->extractOrigin((string) config('app.url'));

        if ($appOrigin !== null && $targetOrigin === $appOrigin) {
            return true;
        }

        $activeClients = OAuthClient::query()
            ->where('revoked', false)
            ->get(['redirect_uris', 'origin_url', 'logout_url']);

        foreach ($activeClients as $client) {
            $candidateUrls = [
                ...$client->redirect_uris,
                ...($client->origin_url !== null ? [$client->origin_url] : []),
                ...($client->logout_url !== null ? [$client->logout_url] : []),
            ];

            foreach ($candidateUrls as $registeredUri) {
                if ($this->extractOrigin($registeredUri) === $targetOrigin) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Extract a normalized scheme://host[:port] origin from an HTTP(S) URL.
     */
    protected function extractOrigin(string $url): ?string
    {
        $parsed = parse_url($url);

        if (! is_array($parsed)) {
            return null;
        }

        $scheme = strtolower((string) ($parsed['scheme'] ?? ''));
        $host = strtolower((string) ($parsed['host'] ?? ''));

        if (! in_array($scheme, ['http', 'https'], true) || $host === '') {
            return null;
        }

        $port = isset($parsed['port']) ? ':'.$parsed['port'] : '';

        return "{$scheme}://{$host}{$port}";
    }
}
