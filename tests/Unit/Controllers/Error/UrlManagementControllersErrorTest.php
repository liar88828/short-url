<?php

namespace Tests\Unit\Controllers\Error;

use App\Data\Validate\StoreItemShortData;
use App\Data\Validate\StoreMasterUrlData;
use App\Data\Validate\StoreShortUrlData;
use App\Data\Validate\UpdateItemShortData;
use App\Data\Validate\UpdateMasterUrlData;
use App\Data\Validate\UpdateShortUrlData;
use App\Http\Controllers\ItemShortController;
use App\Http\Controllers\MasterUrlController;
use App\Http\Controllers\ShortUrlController;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\ShortUrl;
use App\Models\UrlAccessLog;
use App\Services\ItemShortService;
use App\Services\MasterUrlService;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Tests\TestCase;

class UrlManagementControllersErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_master_url_controller_crud_and_empty_index(): void
    {
        $controller = new MasterUrlController(new MasterUrlService);
        $this->assertInstanceOf(InertiaResponse::class, $controller->index());

        $storeData = StoreMasterUrlData::from([
            'original_name' => 'Error Test Master',
            'original_url' => 'https://master-err.test',
            'original_token' => 'secret-tok',
        ]);
        $this->assertTrue($controller->store($storeData)->isRedirect());

        $master = MasterUrl::query()->firstOrFail();
        $this->assertInstanceOf(InertiaResponse::class, $controller->edit($master));

        $updateData = UpdateMasterUrlData::from([
            'original_name' => 'Updated Master',
            'original_url' => 'https://master-updated.test',
            'original_token' => 'secret-tok-2',
        ]);
        $this->assertTrue($controller->update($updateData, $master)->isRedirect());
        $this->assertTrue($controller->destroy($master)->isRedirect());
        $this->assertSame(0, MasterUrl::query()->count());
    }

    public function test_item_short_controller_handles_crud_json_schemas_logs_and_mismatched_delete_log(): void
    {
        $controller = new ItemShortController(new ItemShortService, new MasterUrlService);
        $master = MasterUrl::factory()->create();

        $storeData = StoreItemShortData::from([
            'master_url_id' => $master->id,
            'short_name' => 'Err Short',
            'short_url' => 'err-short',
            'short_token' => 'short-secret-1',
        ]);
        $this->assertTrue($controller->store($storeData)->isRedirect());

        $item = ItemShort::query()->firstOrFail();
        $other = ItemShort::factory()->create(['master_url_id' => $master->id, 'short_url' => 'other-short']);

        $this->assertInstanceOf(InertiaResponse::class, $controller->edit($item));

        $updateData = UpdateItemShortData::from([
            'master_url_id' => $master->id,
            'short_name' => 'Err Short Renamed',
            'short_url' => 'err-short',
            'short_token' => 'short-secret-1',
        ]);
        $this->assertTrue($controller->update($updateData, $item)->isRedirect());

        $allowedReq = Request::create("/item-shorts/{$item->id}/allowed-endpoints", 'PATCH', [
            'allow_endpoints' => null,
        ]);
        $this->assertTrue($controller->updateAllowedEndpoints($allowedReq, $item)->isRedirect());

        $logsResp = $controller->logs(Request::create("/item-shorts/{$item->id}/logs", 'GET', ['status' => 'failed']), $item);
        $this->assertInstanceOf(InertiaResponse::class, $logsResp);

        $jsonSchemasReq = Request::create("/item-shorts/{$item->id}/schemas", 'GET', [], [], [], ['HTTP_ACCEPT' => 'application/json']);
        $schemasResp = $controller->schemas($jsonSchemasReq, $item);
        $this->assertSame(200, $schemasResp->getStatusCode());

        $foreignLog = UrlAccessLog::factory()->create(['short_url' => 'other-short', 'response_status' => 500, 'accessed_at' => now()]);
        $showLogResp = $controller->showLog(Request::create('/', 'GET'), $item, $foreignLog);
        $this->assertSame(200, $showLogResp->getStatusCode());

        // Mismatched itemShort vs foreignLog must abort(404) and keep foreignLog intact
        $destroyLogReq = Request::create('/', 'DELETE', [], [], [], ['HTTP_ACCEPT' => 'application/json']);
        try {
            $controller->destroyLog($destroyLogReq, $item, $foreignLog);
            $this->fail('Expected NotFoundHttpException when deleting mismatched log.');
        } catch (NotFoundHttpException) {
            $this->assertNotNull(UrlAccessLog::query()->find($foreignLog->id));
        }

        $this->assertTrue($controller->destroy($item)->isRedirect());
        $this->assertTrue($controller->destroy($other)->isRedirect());
    }

    public function test_short_url_controller_crud_and_empty_index(): void
    {
        $controller = new ShortUrlController;

        $shortUrl = new ShortUrl([
            'name' => 'Legacy Err',
            'short_code' => 'legacy-err',
            'original_url' => 'https://legacy-err.test',
            'url_token' => 'url-tok-1',
            'api_token' => 'api-tok-1',
        ]);
        $this->assertInstanceOf(InertiaResponse::class, $controller->edit($shortUrl));

        try {
            $controller->index();
            $this->fail('Expected QueryException when legacy short_urls table is missing.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }

        $storeData = StoreShortUrlData::from([
            'name' => 'Legacy Err',
            'short_code' => 'legacy-err',
            'original_url' => 'https://legacy-err.test',
            'url_token' => 'url-tok-1',
            'api_token' => 'api-tok-1',
        ]);
        try {
            $controller->store($storeData);
            $this->fail('Expected QueryException on store.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }

        $shortUrl->id = 999;
        $shortUrl->exists = true;

        $updateData = UpdateShortUrlData::from([
            'name' => 'Legacy Err Updated',
            'short_code' => 'legacy-err',
            'original_url' => 'https://legacy-err-2.test',
            'url_token' => 'url-tok-1',
            'api_token' => 'api-tok-1',
        ]);
        try {
            $controller->update($updateData, $shortUrl);
            $this->fail('Expected QueryException on update.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }

        $this->expectException(QueryException::class);
        $controller->destroy($shortUrl);
    }
}
