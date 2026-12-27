<?php

namespace App\Console\Commands;

use App\Console\Commands\Concerns\WritesCommandResult;
use Illuminate\Console\Command;
use Illuminate\Routing\Route as RoutingRoute;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

/**
 * Find Inertia pages without a valid `Page.layout` breadcrumb definition.
 *
 * Route-prefix to breadcrumb convention:
 *
 * ```php
 * Route::middleware('role:superadmin,keuangan')
 *     ->prefix('keuangan') // parent prefix
 *     ->group(function () {
 *         Route::get('/dashboard', [KeuanganController::class, 'index'])->name('keuangan.dashboard');
 *         Route::get('/data-wisudawan/siakuw', [KeuanganController::class, 'getDataSiakuw'])->name('keuangan.data-wisudawan.siakuw'); // child route
 *     });
 * ```
 *
 * Expected usage example in an Inertia page component:
 *
 * ```tsx
 * KeuanganSiakuwSetting.layout = ({ title }: KeuanganControllerGetDataSiakuwProps) => ({
 *     breadcrumbs: [
 *         { title: 'Dashboard', href: KeuanganController.index().url }, // use '#' when no parent route exists
 *         { title, href: KeuanganController.getDataSiakuw().url },
 *     ],
 * });
 * ```
 *
 * Notes:
 * - Child routes under a route prefix (non-dashboard routes) must define at least 2 breadcrumbs (parent prefix crumb + current page crumb).
 * - The last breadcrumb item's `href` (or `url`) must reference the rendering controller (e.g. `KeuanganController.getDataSiakuw().url`).
 * - When the controller passes a `title` prop to `Inertia::render(...)`, the layout callback should consume `title`.
 * - Add `@ignore-FindLayout` on the same or preceding line of `Inertia::render(...)` to skip a page.
 */
class FindLayout extends Command
{
    use WritesCommandResult;

    protected $signature = 'find:layout 
    {--report : Show only pages with problems} 
    {--title : Show last breadcrumb title} 
    {--controllers=app/Http/Controllers} 
    {--pages=resources/js/pages}
    {--result : Save output to app/Console/Commands/Result/FindLayout.txt}';

    protected $description = 'Find Inertia pages without a valid Page.layout breadcrumb (including parent prefix crumb and controller href)';

    private string $lastTitle = '-';

    public function handle(): int
    {
        $pagesDir = base_path($this->option('pages'));
        $routeIndex = $this->buildRouteIndex();
        $rows = [];
        $seen = [];

        foreach (File::allFiles(base_path($this->option('controllers'))) as $file) {
            $code = $file->getContents();
            $controller = $file->getBasename('.php');
            $namespace = preg_match('/^\s*namespace\s+([^;]+);/m', $code, $ns) ? trim($ns[1]) : null;
            $fqcn = $namespace ? "{$namespace}\\{$controller}" : $controller;

            preg_match_all('/Inertia::render\(\s*[\'"]([^\'"]+)[\'"]/', $code, $m, PREG_OFFSET_CAPTURE);

            foreach ($m[1] as $i => [$page, $offset]) {
                $lineStart = strrpos(substr($code, 0, $offset), "\n") ?: 0;
                $prevLineStart = $lineStart > 0 ? (strrpos(substr($code, 0, $lineStart), "\n") ?: 0) : 0;
                $lineEnd = strpos($code, "\n", $offset) ?: strlen($code);
                $context = substr($code, $prevLineStart, $lineEnd - $prevLineStart);

                if (str_contains($context, '@ignore-FindLayout')) {
                    continue;
                }

                if (isset($seen[$page])) {
                    continue;
                }
                $seen[$page] = true;

                $open = strpos($code, '(', $m[0][$i][1]);
                $call = $open !== false ? ($this->balanced($code, $open) ?? '') : '';
                $hasTitleProp = (bool) preg_match('/[\'"]title[\'"]\s*=>/', $call);

                $method = $this->enclosingMethod($code, $offset);
                $route = $method ? ($routeIndex["{$fqcn}@{$method}"] ?? null) : null;
                $parentPrefix = $this->requiredParentPrefix($route);

                $pageFile = null;
                foreach (['tsx', 'jsx'] as $ext) {
                    if (File::exists("{$pagesDir}/{$page}.{$ext}")) {
                        $pageFile = "{$pagesDir}/{$page}.{$ext}";
                        break;
                    }
                }

                $ctrl = str_replace('\\', '/', $file->getRelativePathname()).':'.(substr_count($code, "\n", 0, $offset) + 1);

                if (! $pageFile) {
                    $rows[] = [$ctrl, $page, 'page file not found', '-'];

                    continue;
                }

                $tsx = File::get($pageFile);
                $status = $this->check($tsx, $controller, $hasTitleProp, $parentPrefix);

                if ($status === 'OK' && $this->option('report')) {
                    continue;
                }

                $rows[] = [$ctrl, $page, $status, $this->lastTitle];
            }
        }

        $headers = ['Controller:Line', 'Page', 'Layout'];

        if ($this->option('title')) {
            $headers[] = 'Last title';
        } else {
            $rows = array_map(fn ($r) => array_slice($r, 0, 3), $rows);
        }

        $this->table($headers, $rows);

        $missing = count(array_filter($rows, fn ($r) => $r[2] !== 'OK'));
        $summary = count($rows)." row(s), {$missing} with problems.";
        $this->info($summary);

        $this->writeResultIfRequested($headers, $rows, $summary);

        return $missing ? 1 : 0;
    }

    private function check(string $tsx, string $controller, bool $hasTitleProp = false, ?string $parentPrefix = null): string
    {
        $this->lastTitle = '-';

        if (! preg_match('/\.layout\s*=\s*/', $tsx, $m, PREG_OFFSET_CAPTURE)) {
            return 'MISSING layout';
        }

        $start = $m[0][1] + strlen($m[0][0]);
        $paramsHasTitle = false;

        // function form: layout = ({ datas, title }: Props) => ({ breadcrumbs: [...] })
        if (($tsx[$start] ?? '') === '(') {
            $params = $this->balanced($tsx, $start);

            if ($params !== null && preg_match('/\G\s*=>\s*\(?\s*/', $tsx, $a, 0, $start + strlen($params))) {
                $paramsHasTitle = (bool) preg_match('/\btitle\b/', $params);
                $start += strlen($params) + strlen($a[0]);
            }
        }

        if (! in_array($tsx[$start] ?? '', ['[', '{'])) {
            return 'MISSING breadcrumb';
        }

        $block = $this->balanced($tsx, $start);

        if ($block === null) {
            return 'MISSING breadcrumb';
        }

        // direct array: layout = [ {...} ]
        if ($block[0] === '[') {
            $crumbs = $block;
        } else {
            // object: layout = { breadcrumbs: [ ... ] }
            if (preg_match('/\bbreadcrumb\s*:/', $block)) {
                return 'WRONG KEY (breadcrumb)';
            }

            if (! preg_match('/\bbreadcrumbs\s*:\s*(?=\[)/', $block, $k, PREG_OFFSET_CAPTURE)) {
                return 'MISSING breadcrumbs';
            }

            $crumbs = $this->balanced($block, $k[0][1] + strlen($k[0][0]));

            if ($crumbs === null) {
                return 'MISSING breadcrumb';
            }
        }

        // last top-level { ... } item in the array
        $items = [];
        $pos = 1;

        while (($pos = strpos($crumbs, '{', $pos)) !== false) {
            $item = $this->balanced($crumbs, $pos);

            if ($item === null) {
                break;
            }

            $items[] = $item;
            $pos += strlen($item);
        }

        if (! $items) {
            return 'MISSING breadcrumb';
        }

        if ($parentPrefix !== null && count($items) < 2) {
            return "MISSING parent breadcrumb ({$parentPrefix})";
        }

        $last = end($items);

        $this->lastTitle = preg_match('/\btitle\s*:\s*([^,}]+)/', $last, $t)
            ? trim($t[1], " '\"`")
            : '-';

        if (count($items) > 1) {
            $prevHref = $this->href($items[count($items) - 2]);

            if ($prevHref !== null && $prevHref === $this->href($last)) {
                return 'LAST CRUMB same as previous';
            }
        }

        $ctrl = preg_quote($controller, '/');

        if (! preg_match('/\b(?:href|url)\s*:\s*[^,}]*?\b'.$ctrl.'\.\w+(?:\[[^\]]+\])?\(/', $last)) {
            return "LAST CRUMB not {$controller}";
        }

        if ($hasTitleProp && ! $paramsHasTitle && ! preg_match('/\w\.title\b/', $block)) {
            return 'TITLE PROP not used in layout';
        }

        return 'OK';
    }

    /** Return the bracket-balanced text starting at $start, skipping string literals. */
    private function balanced(string $s, int $start): ?string
    {
        $depth = 0;
        $quote = null;
        $len = strlen($s);

        for ($i = $start; $i < $len; $i++) {
            $c = $s[$i];

            if ($quote) {
                if ($c === '\\') {
                    $i++;
                } elseif ($c === $quote) {
                    $quote = null;
                }

                continue;
            }

            if ($c === "'" || $c === '"' || $c === '`') {
                $quote = $c;
            } elseif ($c === '[' || $c === '{' || $c === '(') {
                $depth++;
            } elseif ($c === ']' || $c === '}' || $c === ')') {
                if (--$depth === 0) {
                    return substr($s, $start, $i - $start + 1);
                }
            }
        }

        return null;
    }

    private function href(string $item): ?string
    {
        if (! preg_match('/\b(?:href|url)\s*:\s*/', $item, $m, PREG_OFFSET_CAPTURE)) {
            return null;
        }

        $start = $m[0][1] + strlen($m[0][0]);
        $depth = 0;
        $quote = null;
        $len = strlen($item);

        for ($i = $start; $i < $len; $i++) {
            $c = $item[$i];

            if ($quote) {
                if ($c === '\\') {
                    $i++;
                } elseif ($c === $quote) {
                    $quote = null;
                }

                continue;
            }

            if ($c === "'" || $c === '"' || $c === '`') {
                $quote = $c;
            } elseif ($c === '(' || $c === '[' || $c === '{') {
                $depth++;
            } elseif ($c === ')' || $c === ']' || $c === '}') {
                if ($depth === 0) {
                    break;
                }
                $depth--;
            } elseif ($c === ',' && $depth === 0) {
                break;
            }
        }

        return preg_replace('/\s+/', '', substr($item, $start, $i - $start));
    }

    /**
     * Build a map of `Controller@method` to its registered Laravel route (preferring GET routes).
     *
     * @return array<string, RoutingRoute>
     */
    private function buildRouteIndex(): array
    {
        $index = [];

        foreach (Route::getRoutes()->getRoutes() as $route) {
            $action = $route->getActionName();

            if (! str_contains($action, '@')) {
                continue;
            }

            if (! isset($index[$action]) || in_array('GET', $route->methods(), true)) {
                $index[$action] = $route;
            }
        }

        return $index;
    }

    /** Return the enclosing PHP method name before `$offset`, or null if none is found. */
    private function enclosingMethod(string $code, int $offset): ?string
    {
        $before = substr($code, 0, $offset);

        if (! preg_match_all('/\bfunction\s+([A-Za-z_]\w*)\s*\(/', $before, $matches)) {
            return null;
        }

        return end($matches[1]);
    }

    /**
     * Return the route prefix when a route is a child route that requires a parent breadcrumb,
     * or null for top-level / dashboard routes.
     */
    private function requiredParentPrefix(?RoutingRoute $route): ?string
    {
        if (! $route) {
            return null;
        }

        $prefix = trim((string) $route->getPrefix(), '/');
        $uri = trim($route->uri(), '/');

        if ($prefix === '' || $uri === '' || $uri === $prefix) {
            return null;
        }

        $staticSegments = array_values(array_filter(
            explode('/', $uri),
            fn (string $segment): bool => $segment !== '' && ! str_starts_with($segment, '{')
        ));

        if (count($staticSegments) <= 1) {
            return null;
        }

        if (strtolower((string) end($staticSegments)) === 'dashboard') {
            return null;
        }

        return $prefix;
    }
}
