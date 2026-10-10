<?php

namespace Tests\Unit;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Services\SandboxService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SandboxServiceTest extends TestCase
{
    use RefreshDatabase;

    private SandboxService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new SandboxService;
    }

    public function test_get_item_shorts_for_sandbox_returns_items_with_relations_and_visible_tokens(): void
    {
        $master = MasterUrl::factory()->create();
        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_token' => 'sandbox_secret_token_123',
        ]);

        SchemaPayload::factory()->count(2)->create([
            'item_short_id' => $item->id,
        ]);

        $results = $this->service->getItemShortsForSandbox();

        $this->assertCount(1, $results);
        $first = $results->first();
        $this->assertSame($item->id, $first->id);
        $this->assertTrue($first->relationLoaded('masterUrl'));
        $this->assertTrue($first->relationLoaded('schemaPayloads'));
        $this->assertCount(2, $first->schemaPayloads);

        $arrayData = $first->toArray();
        $this->assertArrayHasKey('short_token', $arrayData);
        $this->assertSame('sandbox_secret_token_123', $arrayData['short_token']);
    }
}
