<?php

namespace App\Http\Controllers;

use App\Models\OAuthClient;
use App\Models\SsoLoginLog;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class SsoPopularAppsController extends Controller
{
    /**
     * Display the Popular Apps metrics dashboard.
     */
    public function index(Request $request): Response
    {
        return Inertia::render('sso/popular-apps/index', $this->buildMetricsPayload($request));
    }

    /**
     * Export the Popular Apps ranking report as CSV or JSON.
     */
    public function export(Request $request): HttpResponse
    {
        $payload = $this->buildMetricsPayload($request);
        $format = strtolower($request->string('format', 'csv')->toString());
        $dateStamp = now()->format('Y-m-d');

        if ($format === 'json') {
            return response()->json([
                'filters' => $payload['filters'],
                'summary' => $payload['summary'],
                'apps' => $payload['apps'],
            ], 200, [
                'Content-Disposition' => "attachment; filename=\"popular-apps-{$dateStamp}.json\"",
            ]);
        }

        return response()->streamDownload(function () use ($payload): void {
            $handle = fopen('php://output', 'w');

            if ($handle === false) {
                return;
            }

            fputcsv($handle, ['Rank', 'Application', 'Origin URL', 'Opens', 'Unique Users', 'Share (%)', 'Last Accessed', 'Status']);

            foreach ($payload['apps'] as $idx => $app) {
                fputcsv($handle, [
                    $idx + 1,
                    $app['name'],
                    $app['origin_url'] ?? '-',
                    $app['opens_count'],
                    $app['unique_users_count'],
                    $app['share_percentage'],
                    $app['last_accessed_at'] ?? '-',
                    $app['revoked'] ? 'Revoked' : 'Aktif',
                ]);
            }

            fclose($handle);
        }, "popular-apps-{$dateStamp}.csv", [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Build the aggregated metrics payload for Popular Apps.
     *
     * @return array{
     *     summary: array{total_logins: int, unique_users: int, top_app_name: string|null},
     *     topApps: array<int, array<string, mixed>>,
     *     apps: array<int, array<string, mixed>>,
     *     availableApps: array<int, array{id: string, name: string}>,
     *     filters: array{days: int|null, from: string, to: string, app_ids: array<int, string>, search: string}
     * }
     */
    protected function buildMetricsPayload(Request $request): array
    {
        $daysParam = $request->input('days');
        $days = in_array((int) $daysParam, [7, 14, 30], true) ? (int) $daysParam : null;

        $fromInput = $request->string('from')->trim()->toString();
        $toInput = $request->string('to')->trim()->toString();

        if ($fromInput !== '' && $toInput !== '') {
            $fromDate = Carbon::parse($fromInput)->startOfDay();
            $toDate = Carbon::parse($toInput)->endOfDay();

            if ($fromDate->greaterThan($toDate)) {
                [$fromDate, $toDate] = [$toDate->copy()->startOfDay(), $fromDate->copy()->endOfDay()];
            }
        } else {
            $effectiveDays = $days ?? 30;
            $days = $effectiveDays;
            $toDate = now()->endOfDay();
            $fromDate = now()->subDays($effectiveDays - 1)->startOfDay();
        }

        /** @var array<int, string> $appIds */
        $appIds = collect($request->array('app_ids'))
            ->filter(fn (mixed $id): bool => is_string($id) && trim($id) !== '')
            ->map(fn (mixed $id): string => trim((string) $id))
            ->unique()
            ->values()
            ->all();

        $search = $request->string('search')->trim()->toString();

        $availableApps = OAuthClient::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (OAuthClient $client): array => [
                'id' => (string) $client->getKey(),
                'name' => $client->name,
            ])
            ->values()
            ->all();

        $baseLogQuery = SsoLoginLog::query()
            ->whereBetween('created_at', [$fromDate, $toDate])
            ->when($appIds !== [], fn (Builder $query) => $query->whereIn('oauth_client_id', $appIds));

        $totalLogins = (int) (clone $baseLogQuery)->count();
        $uniqueUsers = (int) (clone $baseLogQuery)->whereNotNull('user_id')->distinct('user_id')->count('user_id');

        /** @var Collection<string, SsoLoginLog> $metricsByClient */
        $metricsByClient = (clone $baseLogQuery)
            ->groupBy('oauth_client_id')
            ->selectRaw('oauth_client_id, COUNT(*) as opens_count, COUNT(DISTINCT user_id) as unique_users_count, MAX(created_at) as last_accessed_at')
            ->get()
            ->keyBy('oauth_client_id');

        $allSelectedClients = OAuthClient::query()
            ->when($appIds !== [], fn (Builder $query) => $query->whereIn('id', $appIds))
            ->get();

        $allRanked = $this->rankClients($allSelectedClients, $metricsByClient, $totalLogins);
        $topApps = array_slice($allRanked, 0, 3);

        $filteredApps = $search === ''
            ? $allRanked
            : array_values(array_filter(
                $allRanked,
                fn (array $app): bool => str_contains(strtolower((string) $app['name']), strtolower($search))
                    || str_contains(strtolower((string) ($app['origin_url'] ?? '')), strtolower($search)),
            ));

        return [
            'summary' => [
                'total_logins' => $totalLogins,
                'unique_users' => $uniqueUsers,
                'top_app_name' => $topApps[0]['name'] ?? null,
            ],
            'topApps' => $topApps,
            'apps' => $filteredApps,
            'availableApps' => $availableApps,
            'filters' => [
                'days' => $days,
                'from' => $fromDate->toDateString(),
                'to' => $toDate->toDateString(),
                'app_ids' => $appIds,
                'search' => $search,
            ],
        ];
    }

    /**
     * Rank OAuth clients by total opens descending, then unique users, then name.
     *
     * @param  Collection<int, OAuthClient>  $clients
     * @param  Collection<string, SsoLoginLog>  $metricsByClient
     * @return array<int, array<string, mixed>>
     */
    protected function rankClients(Collection $clients, Collection $metricsByClient, int $totalLogins): array
    {
        return $clients
            ->map(function (OAuthClient $client) use ($metricsByClient, $totalLogins): array {
                $clientId = (string) $client->getKey();
                $metric = $metricsByClient->get($clientId);

                $opensCount = $metric !== null ? (int) $metric->getAttribute('opens_count') : 0;
                $uniqueUsersCount = $metric !== null ? (int) $metric->getAttribute('unique_users_count') : 0;
                $rawLastAccessed = $metric?->getAttribute('last_accessed_at');

                $lastAccessedIso = match (true) {
                    $rawLastAccessed instanceof DateTimeInterface => Carbon::instance($rawLastAccessed)->toIso8601String(),
                    is_string($rawLastAccessed) && $rawLastAccessed !== '' => Carbon::parse($rawLastAccessed)->toIso8601String(),
                    default => null,
                };

                return [
                    'id' => $clientId,
                    'name' => $client->name,
                    'origin_url' => $client->origin_url ?: ($client->redirect_uris[0] ?? null),
                    'logo_url' => $client->logoUrl(),
                    'revoked' => (bool) $client->revoked,
                    'opens_count' => $opensCount,
                    'unique_users_count' => $uniqueUsersCount,
                    'share_percentage' => $totalLogins > 0 ? round(($opensCount / $totalLogins) * 100, 1) : 0.0,
                    'last_accessed_at' => $lastAccessedIso,
                ];
            })
            ->sort(function (array $a, array $b): int {
                if ($a['opens_count'] !== $b['opens_count']) {
                    return $b['opens_count'] <=> $a['opens_count'];
                }

                if ($a['unique_users_count'] !== $b['unique_users_count']) {
                    return $b['unique_users_count'] <=> $a['unique_users_count'];
                }

                return strcmp((string) $a['name'], (string) $b['name']);
            })
            ->values()
            ->all();
    }
}
