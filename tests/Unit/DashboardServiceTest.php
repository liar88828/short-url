<?php

namespace Tests\Unit;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use App\Services\DashboardService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class DashboardServiceTest extends TestCase
{
    use RefreshDatabase;

    private DashboardService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new DashboardService;
    }

    public function test_get_stats_calculates_all_metrics_correctly(): void
    {
        $master = MasterUrl::factory()->create();
        $item = ItemShort::factory()->create(['master_url_id' => $master->id]);

        $schema = SchemaPayload::factory()->create([
            'item_short_id' => $item->id,
            'is_mock_enabled' => true,
            'validated_at' => now(),
        ]);

        UrlAccessLog::factory()->create([
            'short_url' => $item->short_url,
            'response_status' => 200,
            'duration_ms' => 120,
            'schema_payload_id' => $schema->id,
            'accessed_at' => now(),
        ]);

        UrlAccessLog::factory()->create([
            'short_url' => $item->short_url,
            'response_status' => 500,
            'duration_ms' => 80,
            'schema_payload_id' => null,
            'accessed_at' => now(),
        ]);

        $stats = $this->service->getStats();

        $this->assertSame(1, $stats['total_master_urls']);
        $this->assertSame(1, $stats['total_item_shorts']);
        $this->assertSame(1, $stats['total_schemas']);
        $this->assertSame(1, $stats['mock_enabled_schemas']);
        $this->assertSame(1, $stats['validated_schemas']);
        $this->assertSame(2, $stats['total_requests']);
        $this->assertSame(2, $stats['today_requests']);
        $this->assertSame(50.0, $stats['success_rate']);
        $this->assertSame(100.0, $stats['avg_duration_ms']);
        $this->assertSame(1, $stats['mock_hits']);
        $this->assertSame(1, $stats['real_hits']);
    }

    public function test_get_traffic_days_aggregates_daily_traffic(): void
    {
        $fixedNow = Carbon::parse('2026-10-03 12:00:00');

        UrlAccessLog::factory()->create([
            'response_status' => 200,
            'accessed_at' => $fixedNow->copy()->subDays(1),
        ]);

        UrlAccessLog::factory()->create([
            'response_status' => 500,
            'accessed_at' => $fixedNow->copy()->subDays(1),
        ]);

        $trafficDays = $this->service->getTrafficDays(7, $fixedNow);

        $this->assertCount(7, $trafficDays);
        $yesterday = collect($trafficDays)->firstWhere('date', '2026-10-02');
        $this->assertNotNull($yesterday);
        $this->assertSame(2, $yesterday['total']);
        $this->assertSame(1, $yesterday['success']);
        $this->assertSame(1, $yesterday['errors']);
    }

    public function test_get_recent_logs_returns_limited_logs(): void
    {
        $master = MasterUrl::factory()->create();
        $item = ItemShort::factory()->create(['master_url_id' => $master->id]);
        $schema = SchemaPayload::factory()->create(['item_short_id' => $item->id]);

        UrlAccessLog::factory()->count(10)->create([
            'short_url' => $item->short_url,
            'schema_payload_id' => $schema->id,
            'accessed_at' => now(),
        ]);

        $logs = $this->service->getRecentLogs(5);

        $this->assertCount(5, $logs);
        $this->assertArrayHasKey('id', $logs->first());
        $this->assertArrayHasKey('short_name', $logs->first());
    }

    public function test_get_top_item_shorts_returns_top_records(): void
    {
        $master = MasterUrl::factory()->create();
        $item = ItemShort::factory()->create(['master_url_id' => $master->id]);

        $schema = SchemaPayload::factory()->create([
            'item_short_id' => $item->id,
            'is_mock_enabled' => true,
        ]);

        UrlAccessLog::factory()->count(3)->create([
            'short_url' => $item->short_url,
            'schema_payload_id' => $schema->id,
        ]);

        $topItems = $this->service->getTopItemShorts(5);

        $this->assertCount(1, $topItems);
        $this->assertSame($item->id, $topItems->first()['id']);
        $this->assertSame(3, $topItems->first()['total_logs']);
        $this->assertSame(1, $topItems->first()['total_schemas']);
        $this->assertSame(1, $topItems->first()['mock_count']);
    }

    public function test_get_dashboard_data_combines_all_sections(): void
    {
        $data = $this->service->getDashboardData();

        $this->assertArrayHasKey('stats', $data);
        $this->assertArrayHasKey('trafficDays', $data);
        $this->assertArrayHasKey('recentLogs', $data);
        $this->assertArrayHasKey('topItemShorts', $data);
    }
}
