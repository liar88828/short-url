<?php

declare(strict_types=1);

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Symfony\Component\Finder\Finder;

class ScanEvaComponentsCommand extends Command
{
    /**
     * Map of shadcn/ui component slugs that have an available EVA-UI equivalent.
     *
     * @var array<string, string>
     */
    private const array EVA_EQUIVALENTS = [
        'accordion' => '@eva/accordion',
        'alert' => '@eva/alert',
        'alert-dialog' => '@eva/alert-dialog',
        'badge' => '@eva/badge',
        'button' => '@eva/button',
        'card' => '@eva/card',
        'checkbox' => '@eva/checkbox',
        'collapsible' => '@eva/collapsible',
        'dialog' => '@eva/dialog',
        'input' => '@eva/input',
        'popover' => '@eva/popover',
        'progress' => '@eva/progress',
        'radio-group' => '@eva/radio',
        'select' => '@eva/select',
        'slider' => '@eva/slider',
        'sonner' => '@eva/toast',
        'switch' => '@eva/switch',
        'table' => '@eva/table',
        'tabs' => '@eva/tabs',
        'textarea' => '@eva/input',
        'toast' => '@eva/toast',
        'toggle-group' => '@eva/toggle-group',
        'tooltip' => '@eva/tooltip',
    ];

    protected $signature = 'eva:scan
        {--path=resources/js/pages : Directory to scan for TSX/JSX files}
        {--only-missing : Only show files that do not use any EVA-UI components or classes}
        {--json : Output report as JSON}';

    protected $description = 'Scan frontend TSX/JSX files and report pages/components not using Evangelion UI (EVA-UI)';

    public function handle(): int
    {
        $relativePath = (string) $this->option('path');
        $scanPath = base_path($relativePath);

        if (! is_dir($scanPath)) {
            $this->error("Directory not found: {$scanPath}");

            return self::FAILURE;
        }

        $finder = new Finder;
        $finder->files()->in($scanPath)->name(['*.tsx', '*.jsx'])->sortByName();

        $results = [];

        foreach ($finder as $file) {
            $content = $file->getContents();
            $relativeFile = str_replace(['\\', base_path().'/'], ['/', ''], $file->getRealPath() ?: $file->getPathname());

            $evaSignals = $this->detectEvaSignals($content);
            $nonEvaImports = $this->detectNonEvaUiImports($content);

            $hasEva = $evaSignals !== [];
            $hasNonEva = $nonEvaImports !== [];

            $status = match (true) {
                $hasEva && ! $hasNonEva => 'EVA',
                $hasEva && $hasNonEva => 'PARTIAL',
                default => 'NON-EVA',
            };

            $results[] = [
                'file' => $relativeFile,
                'status' => $status,
                'eva_signals' => $evaSignals,
                'non_eva_imports' => $nonEvaImports,
            ];
        }

        $onlyMissing = (bool) $this->option('only-missing');
        $filtered = $onlyMissing
            ? array_values(array_filter($results, fn (array $row): bool => $row['status'] === 'NON-EVA'))
            : array_values(array_filter($results, fn (array $row): bool => $row['status'] !== 'EVA'));

        if ($this->option('json')) {
            $this->line((string) json_encode([
                'scanned' => count($results),
                'eva_only' => count(array_filter($results, fn (array $row): bool => $row['status'] === 'EVA')),
                'partial' => count(array_filter($results, fn (array $row): bool => $row['status'] === 'PARTIAL')),
                'non_eva' => count(array_filter($results, fn (array $row): bool => $row['status'] === 'NON-EVA')),
                'findings' => $filtered,
            ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

            return self::SUCCESS;
        }

        $evaCount = count(array_filter($results, fn (array $row): bool => $row['status'] === 'EVA'));
        $partialCount = count(array_filter($results, fn (array $row): bool => $row['status'] === 'PARTIAL'));
        $nonEvaCount = count(array_filter($results, fn (array $row): bool => $row['status'] === 'NON-EVA'));

        $this->info(sprintf(
            'Scanned %d files in %s — EVA: %d | Partial: %d | Non-EVA: %d',
            count($results),
            $relativePath,
            $evaCount,
            $partialCount,
            $nonEvaCount,
        ));

        if ($filtered === []) {
            $this->info('All scanned files are using Evangelion UI.');

            return self::SUCCESS;
        }

        $rows = array_map(fn (array $row): array => [
            $row['status'],
            $row['file'],
            $row['non_eva_imports'] !== [] ? implode(', ', $row['non_eva_imports']) : '-',
        ], $filtered);

        $this->table(['Status', 'File', 'Non-EVA UI Imports'], $rows);

        return self::SUCCESS;
    }

    /**
     * @return list<string>
     */
    private function detectEvaSignals(string $content): array
    {
        $signals = [];

        if (preg_match('/@\/components\/evangelion\//', $content) === 1) {
            $signals[] = '@/components/evangelion/*';
        }

        if (preg_match('/\beu-(?:btn|badge|seg|input|field|tooltip|shell)\b/', $content) === 1) {
            $signals[] = '.eu-*';
        }

        if (preg_match('/--(?:eu|eva)-[a-z0-9-]+/', $content) === 1) {
            $signals[] = '--eu-*/--eva-*';
        }

        return $signals;
    }

    /**
     * @return list<string>
     */
    private function detectNonEvaUiImports(string $content): array
    {
        $imports = [];

        if (preg_match_all('/from\s+[\'"]@\/components\/ui\/([a-z0-9-]+)[\'"]/', $content, $matches) > 0) {
            foreach ($matches[1] as $slug) {
                if (isset(self::EVA_EQUIVALENTS[$slug])) {
                    $imports[$slug] = "ui/{$slug} -> ".self::EVA_EQUIVALENTS[$slug];
                }
            }
        }

        if (preg_match('/<textarea\b/', $content) === 1) {
            $imports['raw-textarea'] = '<textarea> -> @eva/input (EvaTextarea)';
        }

        if (preg_match_all('/<input\b([\s\S]{0,400}?)\/?>/', $content, $inputMatches) > 0) {
            foreach ($inputMatches[1] as $attrs) {
                if (preg_match('/type=["\']hidden["\']|\bsr-only\b|\beu-input\b/', $attrs) !== 1) {
                    $imports['raw-input'] = '<input> -> @eva/input (EvaInput)';
                    break;
                }
            }
        }

        if (preg_match_all('/<button\b([\s\S]{0,400}?)>/', $content, $buttonMatches) > 0) {
            foreach ($buttonMatches[1] as $attrs) {
                if (preg_match('/\beu-(?:btn|badge|tab|check|radio|seg)\b/', $attrs) !== 1) {
                    $imports['raw-button'] = '<button> -> @eva/button (EvaButton)';
                    break;
                }
            }
        }

        if (preg_match('/<select\b/', $content) === 1) {
            $imports['raw-select'] = '<select> -> @eva/select (EvaSelect)';
        }

        if (preg_match('/<table\b/', $content) === 1) {
            $imports['raw-table'] = '<table> -> @eva/table (EvaTable)';
        }

        return array_values($imports);
    }
}
