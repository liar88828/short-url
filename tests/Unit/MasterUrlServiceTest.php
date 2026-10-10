<?php

namespace Tests\Unit;

use App\Data\Validate\StoreMasterUrlData;
use App\Data\Validate\UpdateMasterUrlData;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Services\MasterUrlService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterUrlServiceTest extends TestCase
{
    use RefreshDatabase;

    private MasterUrlService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new MasterUrlService;
    }

    public function test_get_master_urls_list_returns_ordered_master_urls(): void
    {
        $m3 = MasterUrl::factory()->create(['original_name' => 'Zebra Service']);
        $m1 = MasterUrl::factory()->create(['original_name' => 'Alpha Service']);
        $m2 = MasterUrl::factory()->create(['original_name' => 'Beta Service']);

        $list = $this->service->getMasterUrlsList();

        $this->assertCount(3, $list);
        $this->assertSame(['Alpha Service', 'Beta Service', 'Zebra Service'], $list->pluck('original_name')->all());
        $this->assertArrayHasKey('id', $list->first()->toArray());
        $this->assertArrayHasKey('original_name', $list->first()->toArray());
        $this->assertArrayHasKey('original_url', $list->first()->toArray());
    }

    public function test_get_paginated_master_urls_returns_paginated_results_with_visible_tokens(): void
    {
        $master1 = MasterUrl::factory()->create([
            'original_token' => 'secret_token_1',
            'created_at' => now()->subMinutes(10),
        ]);
        $itemShort1 = ItemShort::factory()->for($master1)->create([
            'short_token' => 'short_secret_1',
        ]);
        SchemaPayload::factory()->for($itemShort1)->create();

        $master2 = MasterUrl::factory()->create([
            'original_token' => 'secret_token_2',
            'created_at' => now(),
        ]);
        $itemShort2 = ItemShort::factory()->for($master2)->create([
            'short_token' => 'short_secret_2',
        ]);
        SchemaPayload::factory()->for($itemShort2)->create();

        $result = $this->service->getPaginatedMasterUrls(10);

        $this->assertCount(2, $result->items());
        $this->assertSame(2, $result->total());

        // Master URLs should be in latest order
        $firstItem = $result->items()[0];
        $this->assertSame($master2->id, $firstItem->id);

        // Tokens must be visible in serialized/array representation
        $firstArray = $firstItem->toArray();
        $this->assertArrayHasKey('original_token', $firstArray);
        $this->assertSame('secret_token_2', $firstArray['original_token']);
        $this->assertArrayHasKey('item_shorts', $firstArray);
        $this->assertNotEmpty($firstArray['item_shorts']);
        $this->assertArrayHasKey('short_token', $firstArray['item_shorts'][0]);
        $this->assertSame('short_secret_2', $firstArray['item_shorts'][0]['short_token']);
    }

    public function test_prepare_for_edit_makes_original_token_visible(): void
    {
        $masterUrl = MasterUrl::factory()->create([
            'original_token' => 'my-hidden-token',
        ]);

        // Prior to prepareForEdit, original_token is hidden in toArray()
        $this->assertArrayNotHasKey('original_token', $masterUrl->toArray());

        $prepared = $this->service->prepareForEdit($masterUrl);

        $this->assertSame($masterUrl->id, $prepared->id);
        $this->assertArrayHasKey('original_token', $prepared->toArray());
        $this->assertSame('my-hidden-token', $prepared->toArray()['original_token']);
    }

    public function test_create_with_store_master_url_data(): void
    {
        $data = new StoreMasterUrlData(
            original_name: 'Payment Service',
            original_url: 'https://api.payment.example.com',
            original_token: 'bearer_token_xyz'
        );

        $masterUrl = $this->service->create($data);

        $this->assertInstanceOf(MasterUrl::class, $masterUrl);
        $this->assertDatabaseHas('master_urls', [
            'id' => $masterUrl->id,
            'original_name' => 'Payment Service',
            'original_url' => 'https://api.payment.example.com',
            'original_token' => 'bearer_token_xyz',
        ]);
    }

    public function test_create_with_array(): void
    {
        $data = [
            'original_name' => 'User Auth Service',
            'original_url' => 'https://auth.example.com/api',
            'original_token' => 'auth_key_123',
        ];

        $masterUrl = $this->service->create($data);

        $this->assertInstanceOf(MasterUrl::class, $masterUrl);
        $this->assertDatabaseHas('master_urls', [
            'id' => $masterUrl->id,
            'original_name' => 'User Auth Service',
            'original_url' => 'https://auth.example.com/api',
            'original_token' => 'auth_key_123',
        ]);
    }

    public function test_update_with_update_master_url_data(): void
    {
        $masterUrl = MasterUrl::factory()->create([
            'original_name' => 'Old Name',
            'original_url' => 'https://old.example.com',
            'original_token' => 'old_token',
        ]);

        $data = new UpdateMasterUrlData(
            original_name: 'New Name',
            original_url: 'https://new.example.com',
            original_token: 'new_token'
        );

        $updated = $this->service->update($masterUrl, $data);

        $this->assertSame($masterUrl->id, $updated->id);
        $this->assertDatabaseHas('master_urls', [
            'id' => $masterUrl->id,
            'original_name' => 'New Name',
            'original_url' => 'https://new.example.com',
            'original_token' => 'new_token',
        ]);
    }

    public function test_update_with_array(): void
    {
        $masterUrl = MasterUrl::factory()->create([
            'original_name' => 'Initial Name',
            'original_url' => 'https://initial.example.com',
            'original_token' => 'initial_token',
        ]);

        $updated = $this->service->update($masterUrl, [
            'original_name' => 'Updated Name Array',
        ]);

        $this->assertSame('Updated Name Array', $updated->original_name);
        $this->assertDatabaseHas('master_urls', [
            'id' => $masterUrl->id,
            'original_name' => 'Updated Name Array',
            'original_url' => 'https://initial.example.com',
        ]);
    }

    public function test_delete_removes_master_url(): void
    {
        $masterUrl = MasterUrl::factory()->create();

        $result = $this->service->delete($masterUrl);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('master_urls', [
            'id' => $masterUrl->id,
        ]);
    }
}
