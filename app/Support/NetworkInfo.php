<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Request;

class NetworkInfo
{
    /**
     * Resolve the reachable API base URL and server IPv4 address for the current request.
     *
     * @return array{api_url: string, server_ip: string}
     */
    public static function resolve(Request $request): array
    {
        $serverIp = self::detectServerIpv4($request);

        return [
            'api_url' => self::buildApiUrl($request, $serverIp),
            'server_ip' => $serverIp,
        ];
    }

    public static function detectServerIpv4(Request $request): string
    {
        $socket = @stream_socket_client('udp://8.8.8.8:80', $errno, $errstr, 0.2);
        if (is_resource($socket)) {
            $localName = stream_socket_get_name($socket, false);
            fclose($socket);

            if (is_string($localName)) {
                $candidate = explode(':', $localName)[0];
                if (filter_var($candidate, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
                    return $candidate;
                }
            }
        }

        $hostname = gethostname();
        if (is_string($hostname) && $hostname !== '') {
            $resolved = gethostbyname($hostname);
            if ($resolved !== $hostname && $resolved !== '127.0.0.1' && filter_var($resolved, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
                return $resolved;
            }
        }

        $serverAddr = (string) $request->server('SERVER_ADDR', '');
        if ($serverAddr !== '' && filter_var($serverAddr, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
            return $serverAddr;
        }

        return (string) ($request->ip() ?: '127.0.0.1');
    }

    private static function buildApiUrl(Request $request, string $serverIp): string
    {
        $scheme = $request->getScheme();
        $host = $request->getHost();
        $port = $request->getPort();

        if (in_array($host, ['127.0.0.1', 'localhost', '::1'], true) && $serverIp !== '127.0.0.1') {
            $isDefaultPort = ($scheme === 'http' && $port === 80) || ($scheme === 'https' && $port === 443);
            $portSuffix = $isDefaultPort || $port === null ? '' : ":{$port}";

            return "{$scheme}://{$serverIp}{$portSuffix}/api";
        }

        return $request->getSchemeAndHttpHost().'/api';
    }
}
