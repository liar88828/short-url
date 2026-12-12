<?php

namespace App\Services;

use App\Models\SsoLoginLog;
use App\Models\UrlAccessLog;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class ObservabilityLogsService
{
    private const MAX_READ_BYTES = 2 * 1024 * 1024; // 2 MB tail for fast parsing

    /**
     * List available log files inside storage/logs sorted by last modified descending.
     *
     * @return list<array{name: string, size_bytes: int, size_human: string, modified_at: string}>
     */
    public function listLogFiles(): array
    {
        $logDir = storage_path('logs');
        if (! File::isDirectory($logDir)) {
            return [];
        }

        $files = [];
        foreach (File::files($logDir) as $file) {
            if ($file->getExtension() !== 'log') {
                continue;
            }

            $size = $file->getSize();
            $files[] = [
                'name' => $file->getFilename(),
                'size_bytes' => $size,
                'size_human' => $this->formatBytes($size),
                'modified_at' => Carbon::createFromTimestamp($file->getMTime())->toIso8601String(),
                '_mtime' => $file->getMTime(),
            ];
        }

        usort($files, fn (array $a, array $b): int => $b['_mtime'] <=> $a['_mtime']);

        return array_map(static function (array $item): array {
            unset($item['_mtime']);

            return $item;
        }, $files);
    }

    /**
     * Parse, filter, and paginate system Monolog entries from a log file.
     *
     * @return array{
     *     entries: list<array<string, mixed>>,
     *     meta: array{current_page: int, last_page: int, per_page: int, total: int, from: int, to: int},
     *     summary: array{total: int, error: int, warning: int, info: int, debug: int},
     *     truncated: bool
     * }
     */
    public function getSystemLogs(
        string $fileName,
        string $level = '',
        string $search = '',
        int $page = 1,
        int $perPage = 25,
    ): array {
        $path = $this->resolveSafeLogPath($fileName);
        if ($path === null || ! File::exists($path)) {
            return [
                'entries' => [],
                'meta' => [
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => $perPage,
                    'total' => 0,
                    'from' => 0,
                    'to' => 0,
                ],
                'summary' => ['total' => 0, 'error' => 0, 'warning' => 0, 'info' => 0, 'debug' => 0],
                'truncated' => false,
            ];
        }

        $fileSize = File::size($path);
        $truncated = $fileSize > self::MAX_READ_BYTES;
        $rawContent = $this->readTail($path, self::MAX_READ_BYTES);
        $parsed = $this->parseMonologEntries($rawContent, $fileName);

        // Newest entries first
        $entries = array_reverse($parsed);

        $summary = [
            'total' => count($entries),
            'error' => 0,
            'warning' => 0,
            'info' => 0,
            'debug' => 0,
        ];

        foreach ($entries as $entry) {
            $bucket = $this->normalizeLevelBucket((string) $entry['level']);
            $summary[$bucket]++;
        }

        $filtered = array_values(array_filter($entries, function (array $entry) use ($level, $search): bool {
            if ($level !== '' && $level !== 'all') {
                $bucket = $this->normalizeLevelBucket((string) $entry['level']);
                if ($bucket !== strtolower($level) && strtolower((string) $entry['level']) !== strtolower($level)) {
                    return false;
                }
            }

            if ($search !== '') {
                $needle = mb_strtolower($search);
                $haystack = mb_strtolower(
                    $entry['message'].' '.$entry['level'].' '.($entry['context_raw'] ?? '').' '.($entry['stack_trace'] ?? '')
                );
                if (! str_contains($haystack, $needle)) {
                    return false;
                }
            }

            return true;
        }));

        $total = count($filtered);
        $lastPage = max(1, (int) ceil($total / $perPage));
        $currentPage = max(1, min($page, $lastPage));
        $offset = ($currentPage - 1) * $perPage;
        $items = array_slice($filtered, $offset, $perPage);

        return [
            'entries' => $items,
            'meta' => [
                'current_page' => $currentPage,
                'last_page' => $lastPage,
                'per_page' => $perPage,
                'total' => $total,
                'from' => $total > 0 ? $offset + 1 : 0,
                'to' => $total > 0 ? min($offset + $perPage, $total) : 0,
            ],
            'summary' => $summary,
            'truncated' => $truncated,
        ];
    }

    /**
     * Fetch paginated Gateway & API v1 access logs.
     *
     * @return LengthAwarePaginator<int, UrlAccessLog>
     */
    public function getGatewayLogs(string $search = '', string $status = ''): LengthAwarePaginator
    {
        return UrlAccessLog::query()
            ->with(['schemaPayload.itemShort:id,short_name,short_url'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($sub) use ($search): void {
                    $sub->where('request_path', 'like', "%{$search}%")
                        ->orWhere('short_url', 'like', "%{$search}%")
                        ->orWhere('failure_reason', 'like', "%{$search}%")
                        ->orWhere('ip_address', 'like', "%{$search}%");
                });
            })
            ->when($status !== '' && $status !== 'all', function ($query) use ($status): void {
                if ($status === 'error') {
                    $query->where('response_status', '>=', 400);
                } elseif ($status === 'success') {
                    $query->whereBetween('response_status', [200, 299]);
                }
            })
            ->orderByDesc('accessed_at')
            ->paginate(25)
            ->withQueryString();
    }

    /**
     * Fetch paginated SSO authentication logs.
     *
     * @return LengthAwarePaginator<int, SsoLoginLog>
     */
    public function getSsoLogs(string $search = '', string $status = ''): LengthAwarePaginator
    {
        return SsoLoginLog::query()
            ->with(['user:id,name,email', 'oauthClient:id,name'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($sub) use ($search): void {
                    $sub->where('application_name', 'like', "%{$search}%")
                        ->orWhere('ip_address', 'like', "%{$search}%")
                        ->orWhere('status', 'like', "%{$search}%");
                });
            })
            ->when($status !== '' && $status !== 'all', function ($query) use ($status): void {
                $query->where('status', strtoupper($status));
            })
            ->orderByDesc('created_at')
            ->paginate(25)
            ->withQueryString();
    }

    /**
     * Truncate a log file safely.
     */
    public function clearLogFile(string $fileName): bool
    {
        $path = $this->resolveSafeLogPath($fileName);
        if ($path === null || ! File::exists($path)) {
            return false;
        }

        File::put($path, '');

        return true;
    }

    public function resolveSafeLogPath(string $fileName): ?string
    {
        $base = basename(trim($fileName));
        if ($base === '' || ! str_ends_with($base, '.log')) {
            return null;
        }

        $logDir = realpath(storage_path('logs'));
        if ($logDir === false) {
            return null;
        }

        $target = $logDir.DIRECTORY_SEPARATOR.$base;

        return is_file($target) ? $target : null;
    }

    private function readTail(string $path, int $maxBytes): string
    {
        $size = filesize($path);
        if ($size === false || $size === 0) {
            return '';
        }

        $handle = fopen($path, 'rb');
        if ($handle === false) {
            return '';
        }

        try {
            if ($size > $maxBytes) {
                fseek($handle, -$maxBytes, SEEK_END);
                // Discard partial first line after seek
                fgets($handle);
            }

            $content = stream_get_contents($handle);

            return is_string($content) ? $content : '';
        } finally {
            fclose($handle);
        }
    }

    /**
     * Parse raw Monolog text into structured entries.
     *
     * @return list<array<string, mixed>>
     */
    private function parseMonologEntries(string $rawContent, string $fileName): array
    {
        if (trim($rawContent) === '') {
            return [];
        }

        $lines = preg_split("/\r\n|\n|\r/", $rawContent) ?: [];
        $pattern = '/^\[(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:[+-]\d{2}:\d{2}|Z)?)\]\s+([A-Za-z0-9_.-]+)\.([A-Z]+):\s*(.*)$/';

        $entries = [];
        $current = null;
        $stackLines = [];
        $index = 0;

        $flush = static function () use (&$current, &$stackLines, &$entries): void {
            if ($current === null) {
                return;
            }

            $traceText = trim(implode("\n", $stackLines));
            $current['stack_trace'] = $traceText !== '' ? Str::limit($traceText, 20000, "\n... (truncated)") : null;
            $current['has_stack_trace'] = $traceText !== '';
            $entries[] = $current;
            $current = null;
            $stackLines = [];
        };

        foreach ($lines as $line) {
            if (preg_match($pattern, $line, $matches) === 1) {
                $flush();
                $index++;

                $timestamp = $matches[1];
                $environment = $matches[2];
                $level = strtolower($matches[3]);
                $body = trim($matches[4]);

                [$message, $context, $contextRaw] = $this->splitMessageAndContext($body);

                $current = [
                    'id' => substr(md5($fileName.':'.$index.':'.$timestamp), 0, 12),
                    'timestamp' => $timestamp,
                    'environment' => $environment,
                    'level' => $level,
                    'message' => $message,
                    'context' => $context,
                    'context_raw' => $contextRaw,
                    'stack_trace' => null,
                    'has_stack_trace' => false,
                ];
            } elseif ($current !== null) {
                $stackLines[] = $line;
            }
        }

        $flush();

        return $entries;
    }

    /**
     * Separate a Monolog message from its trailing JSON context block.
     *
     * @return array{0: string, 1: array<string, mixed>|null, 2: ?string}
     */
    private function splitMessageAndContext(string $body): array
    {
        $jsonStart = strrpos($body, ' {');
        if ($jsonStart === false && str_starts_with($body, '{')) {
            $jsonStart = 0;
        }

        if ($jsonStart !== false) {
            $candidate = trim(substr($body, $jsonStart));
            if (str_ends_with($candidate, '}')) {
                $decoded = json_decode($candidate, true);
                if (is_array($decoded)) {
                    $message = trim(substr($body, 0, $jsonStart));

                    return [
                        $message !== '' ? $message : $body,
                        $decoded,
                        json_encode($decoded, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) ?: $candidate,
                    ];
                }
            }
        }

        return [$body, null, null];
    }

    private function normalizeLevelBucket(string $level): string
    {
        return match (strtolower($level)) {
            'emergency', 'alert', 'critical', 'error' => 'error',
            'warning' => 'warning',
            'debug' => 'debug',
            default => 'info',
        };
    }

    private function formatBytes(int $bytes): string
    {
        if ($bytes < 1024) {
            return "{$bytes} B";
        }
        if ($bytes < 1048576) {
            return round($bytes / 1024, 1).' KB';
        }

        return round($bytes / 1048576, 2).' MB';
    }
}
