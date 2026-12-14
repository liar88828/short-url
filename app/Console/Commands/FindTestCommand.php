<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use ReflectionClass;
use ReflectionMethod;
use Symfony\Component\Finder\Finder;

class FindTestCommand extends Command
{
    protected $signature = 'find:test 
    {method? : Method name to search for} 
    {--path=tests : Directory to search for tests} 
    {--scan=* : Directories to scan for methods (default: Http/Controllers, Http/Services)}
    {--empty : Only show methods that have NO test coverage}
    {--error : Only include test files whose namespace contains Error}
    {--exceptTest=* : Exclude test files whose namespace contains given string(s), e.g. ErrorTest}';

    protected $description = 'Find unit test methods that call a given method, or scan all Controllers/Services for test coverage';

    public function handle(): int
    {
        $method = $this->argument('method');

        if ($method) {
            $this->findSingleMethod($method);

            return self::SUCCESS;
        }

        $this->scanAll();

        return self::SUCCESS;
    }

    protected function findSingleMethod(string $method): void
    {
        $testPath = base_path($this->option('path'));
        $callers = $this->findCallersInTests($method, $testPath);

        if (empty($callers)) {
            $this->warn("No test found calling method: {$method}");

            return;
        }

        if ($this->option('empty')) {
            // asked for "not implemented" but this one IS implemented
            $this->warn("Method {$method} already has test coverage.");

            return;
        }

        foreach ($callers as $c) {
            $this->line("{$c['file']} :: {$c['test']}");
        }
    }

    protected function scanAll(): void
    {
        $scanDirs = $this->option('scan') ?: [
            app_path('Http/Controllers'),
            app_path('Services'), // was app_path('Services')
        ];

        $testPath = base_path($this->option('path'));
        $emptyOnly = $this->option('empty');

        $totalEmpty = 0;

        foreach ($scanDirs as $dir) {
            if (! is_dir($dir)) {
                $this->warn("Skipping missing directory: {$dir}");

                continue;
            }

            $totalEmpty += $this->scanDirectory($dir, $testPath, $emptyOnly);
        }

        if ($emptyOnly) {
            $this->newLine();
            $this->comment("Total methods without test coverage: {$totalEmpty}");
        }
    }

    protected function scanDirectory(string $dir, string $testPath, bool $emptyOnly): int
    {
        $finder = (new Finder)->files()->in($dir)->name('*.php');
        $emptyCount = 0;

        foreach ($finder as $file) {
            $class = $this->resolveClassName($file->getPathname());

            if (! $class || ! class_exists($class)) {
                continue;
            }

            $reflection = new ReflectionClass($class);

            if ($reflection->isAbstract() || $reflection->isInterface()) {
                continue;
            }

            $lines = [];

            foreach ($reflection->getMethods(ReflectionMethod::IS_PUBLIC) as $m) {
                if ($m->class !== $class || $m->isConstructor()) {
                    continue;
                }

                if ($this->isDeprecated($m)) {
                    continue;
                }

                $callers = $this->findCallersInTests($m->getName(), $testPath);

                if (empty($callers)) {
                    $emptyCount++;
                    $lines[] = "  <fg=red>✗</> {$m->getName()}()  -- no test found";
                } elseif (! $emptyOnly) {
                    $lines[] = "  <fg=green>✓</> {$m->getName()}()  -- ".count($callers).' test(s)';
                    foreach ($callers as $c) {
                        $lines[] = "      {$c['file']} :: {$c['test']}";
                    }
                }
            }

            if (! empty($lines)) {
                $this->info("\n{$class}");
                foreach ($lines as $line) {
                    $this->line($line);
                }
            }
        }

        return $emptyCount;
    }

    protected function isDeprecated(ReflectionMethod $method): bool
    {
        // Native #[Deprecated] attribute (PHP 8.4+) or any custom Deprecated attribute
        foreach ($method->getAttributes() as $attribute) {
            $name = $attribute->getName();

            if ($name === 'Deprecated' || str_ends_with($name, '\\Deprecated')) {
                return true;
            }
        }

        // Fallback: @deprecated in docblock, for older PHP / annotation style
        $doc = $method->getDocComment();

        if ($doc && str_contains($doc, '@deprecated')) {
            return true;
        }

        return false;
    }

    protected function findCallersInTests(string $method, string $testPath): array
    {
        $results = [];

        if (! is_dir($testPath)) {
            return $results;
        }

        $exceptNamespaces = $this->option('exceptTest');
        $errorOnly = (bool) $this->option('error');

        $finder = (new Finder)->files()->in($testPath)->name('*.php');

        foreach ($finder as $file) {
            $content = $file->getContents();

            if (! str_contains($content, "->{$method}(")) {
                continue;
            }

            if ($errorOnly && ! $this->namespaceMatches($content, ['Error'])) {
                continue;
            }

            if (! empty($exceptNamespaces) && $this->namespaceMatches($content, $exceptNamespaces)) {
                continue;
            }

            preg_match_all('/public function (test_\w+)\s*\([^)]*\)\s*:?\s*\w*\s*\{/', $content, $matches, PREG_OFFSET_CAPTURE);

            foreach ($matches[1] as $i => $match) {
                [$testName, $offset] = $match;
                $nextOffset = $matches[1][$i + 1][1] ?? strlen($content);
                $body = substr($content, $offset, $nextOffset - $offset);

                if (str_contains($body, "->{$method}(")) {
                    $results[] = [
                        'file' => $file->getRelativePathname(),
                        'test' => $testName,
                    ];
                }
            }
        }

        return $results;
    }

    protected function namespaceMatches(string $content, array $needles): bool
    {
        if (! preg_match('/namespace\s+(.+?);/', $content, $nsMatch)) {
            return false;
        }

        $namespace = $nsMatch[1];

        foreach ($needles as $needle) {
            if (str_contains($namespace, $needle)) {
                return true;
            }
        }

        return false;
    }

    protected function resolveClassName(string $path): ?string
    {
        $contents = file_get_contents($path);

        if (! preg_match('/namespace\s+(.+?);/', $contents, $nsMatch)) {
            return null;
        }

        if (! preg_match('/class\s+(\w+)/', $contents, $classMatch)) {
            return null;
        }

        return $nsMatch[1].'\\'.$classMatch[1];
    }
}
