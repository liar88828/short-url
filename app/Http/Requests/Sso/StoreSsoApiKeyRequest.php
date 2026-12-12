<?php

namespace App\Http\Requests\Sso;

use App\Services\SsoApiKeyService;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Symfony\Component\HttpFoundation\IpUtils;

class StoreSsoApiKeyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $service = app(SsoApiKeyService::class);

        return [
            'name' => ['required', 'string', 'max:255'],
            'provider' => ['nullable', 'string', 'max:255'],
            'rate_limit' => ['required', 'integer', 'min:1', 'max:1000000'],
            'allowed_ips' => [
                'required',
                'string',
                function (string $attribute, mixed $value, Closure $fail) use ($service): void {
                    $lines = $service->parseLines(is_string($value) ? $value : '');

                    if ($lines === []) {
                        $fail('At least one IP address or CIDR range is required.');

                        return;
                    }

                    foreach ($lines as $line) {
                        if (! $this->isValidIpOrCidr($line)) {
                            $fail("Invalid IP or CIDR format: {$line}");

                            return;
                        }
                    }
                },
            ],
            'permissions' => [
                'required',
                'string',
                function (string $attribute, mixed $value, Closure $fail) use ($service): void {
                    $lines = $service->parseLines(is_string($value) ? $value : '');

                    if ($lines === []) {
                        $fail('At least one permission rule is required.');

                        return;
                    }

                    foreach ($lines as $line) {
                        if (preg_match('/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|ANY|\*):\/.*$/i', $line) !== 1) {
                            $fail("Invalid permission format: {$line}. Expected METHOD:/path");

                            return;
                        }
                    }
                },
            ],
        ];
    }

    protected function isValidIpOrCidr(string $entry): bool
    {
        if (filter_var($entry, FILTER_VALIDATE_IP) !== false) {
            return true;
        }

        if (! str_contains($entry, '/')) {
            return false;
        }

        [$ip, $prefix] = explode('/', $entry, 2);

        if (filter_var($ip, FILTER_VALIDATE_IP) === false || ! ctype_digit($prefix)) {
            return false;
        }

        $maxPrefix = str_contains($ip, ':') ? 128 : 32;
        $prefixInt = (int) $prefix;

        if ($prefixInt < 0 || $prefixInt > $maxPrefix) {
            return false;
        }

        return IpUtils::checkIp($ip, $entry);
    }
}
