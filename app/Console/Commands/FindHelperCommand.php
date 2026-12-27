<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Console\Commands\Concerns\WritesCommandResult;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

class FindHelperCommand extends Command
{
    use WritesCommandResult;

    protected $signature = 'find:helper
        {--view : Show detailed inline helper findings in a table}
        {--pages=resources/js/pages : Directory to scan relative to base_path}
        {--result : Save output to app/Console/Commands/Result/FindHelperCommand.txt}';

    protected $description = 'Find non-component helper functions and inline transformation helpers inside view/page files';

    public function handle(): int
    {
        $pagesDir = base_path((string) $this->option('pages'));

        if (! File::isDirectory($pagesDir)) {
            $this->error("Directory not found: {$pagesDir}");

            return self::FAILURE;
        }

        $rows = [];

        foreach (File::allFiles($pagesDir) as $file) {
            if (! in_array($file->getExtension(), ['ts', 'tsx', 'js', 'jsx'], true)) {
                continue;
            }

            $relativePath = str_replace('\\', '/', $file->getRelativePathname());
            $content = $file->getContents();
            $lines = preg_split('/\r\n|\r|\n/', $content) ?: [];

            foreach ($lines as $index => $line) {
                $lineNumber = $index + 1;
                $trimmed = trim($line);

                if ($trimmed === '' || str_starts_with($trimmed, '//') || str_starts_with($trimmed, '/*') || str_starts_with($trimmed, '*')) {
                    continue;
                }

                // 0. Re-exports of @/lib helpers from page/types files
                if (preg_match('/^export\s+\{([^}]+)\}\s+from\s+[\'"](@\/lib\/[^\'"]+)[\'"]/', $line, $m)) {
                    $rows[] = [
                        "{$relativePath}:{$lineNumber}",
                        'Helper Re-export',
                        trim($m[1]),
                        "Import directly from {$m[2]}",
                    ];

                    continue;
                }

                // 0b. Top-level constant arrays/objects that belong in @/lib/constant
                if (preg_match('/^(?:export\s+)?const\s+([A-Z][A-Z0-9_]*)\s*(?::[^=]+)?=\s*(?:\[|\{)/', $line, $m)) {
                    $rows[] = [
                        "{$relativePath}:{$lineNumber}",
                        'Local Constant',
                        $m[1],
                        'Move to @/lib/constant',
                    ];

                    continue;
                }

                // 1. Top-level or exported lowercase helper functions: function foo(...) / const foo = (...) =>
                if (preg_match('/^(?:export\s+)?function\s+([a-z][A-Za-z0-9_]*)\s*\(/', $line, $m)) {
                    $rows[] = [
                        "{$relativePath}:{$lineNumber}",
                        'Helper Function',
                        $m[1].'()',
                        'Move to @/lib/formater or @/lib/utils',
                    ];

                    continue;
                }

                if (preg_match('/^(?:export\s+)?const\s+([a-z][A-Za-z0-9_]*)\s*=\s*(?:\([^)]*\)|[A-Za-z0-9_]+)\s*(?::[^=]+)?=>/', $line, $m)) {
                    $rows[] = [
                        "{$relativePath}:{$lineNumber}",
                        'Arrow Helper',
                        $m[1].'()',
                        'Move to @/lib/formater or @/lib/utils',
                    ];

                    continue;
                }

                // 2. Inline multi-step transformation helpers inside components (e.g. .replace().replace().trim(), Intl.*, URL.*, cookie.match)
                if (preg_match('/\b(?:new\s+Intl\.(?:DateTimeFormat|NumberFormat|RelativeTimeFormat)|document\.cookie\.match|URL\.createObjectURL)\b/', $line, $m)) {
                    $rows[] = [
                        "{$relativePath}:{$lineNumber}",
                        'Inline Utility',
                        $m[0],
                        'Extract to @/lib/formater or @/lib/utils',
                    ];

                    continue;
                }

                if (preg_match('/const\s+([a-z][A-Za-z0-9_]*)\s*=\s*[A-Za-z0-9_.]+\s*$/', $line, $m)) {
                    $nextLine = $lines[$index + 1] ?? '';
                    if (preg_match('/^\s*\.(?:replace|split|map|filter|join|trim)\(/', $nextLine)) {
                        $rows[] = [
                            "{$relativePath}:{$lineNumber}",
                            'Inline Transform',
                            $m[1],
                            'Extract to @/lib/formater or @/lib/utils',
                        ];
                    }
                }
            }
        }

        $headers = ['File:Line', 'Kind', 'Helper', 'Suggestion'];

        if ($this->option('view') || $rows !== []) {
            $this->table($headers, $rows);
        }

        $count = count($rows);
        $summary = "{$count} inline helper(s) found.";

        if ($count > 0) {
            $this->error($summary);
            $this->writeResultIfRequested($headers, $rows, $summary);

            return self::FAILURE;
        }

        $this->info('0 inline helpers found. All helpers are centralized.');
        $this->writeResultIfRequested($headers, $rows, $summary);

        return self::SUCCESS;
    }
}
