<?php

declare(strict_types=1);

namespace App\Console\Commands\Concerns;

use Illuminate\Support\Facades\File;

trait WritesCommandResult
{
    /**
     * Write command table output and summary to a result file when --result is enabled.
     *
     * @param  array<int, string>  $headers
     * @param  array<int, array<int, mixed>>  $rows
     */
    protected function writeResultIfRequested(array $headers, array $rows, string $summary, ?string $filename = null): void
    {
        if (! $this->hasOption('result') || ! $this->option('result')) {
            return;
        }

        $targetFilename = $filename ?? class_basename($this).'.txt';
        $resultPath = app_path('Console/Commands/Result/'.$targetFilename);

        File::ensureDirectoryExists(dirname($resultPath));

        $lines = [implode("\t", $headers)];

        foreach ($rows as $row) {
            $lines[] = implode("\t", array_map(static fn (mixed $cell): string => (string) $cell, $row));
        }

        $lines[] = '';
        $lines[] = $summary;

        File::put($resultPath, implode(PHP_EOL, $lines).PHP_EOL);

        $this->info("Saved result to {$resultPath}");
    }
}
