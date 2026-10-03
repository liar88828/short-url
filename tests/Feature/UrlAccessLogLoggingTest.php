<?php

namespace Tests\Feature;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Models\SchemaPayload;
use App\Models\UrlAccessLog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Tests that every gateway request — successful or rejected — is faithfully
 * recorded in url_access_logs with the correct fields.
 */
class UrlAccessLogLoggingTest extends TestCase
{
    use RefreshDatabase;

    // -------------------------------------------------------------------------
    // Auth failure logging
    // -------------------------------------------------------------------------

    public function test_missing_token_logs_auth_failure_with_reason(): void
    {
        ItemShort::factory()->create(['short_url' => 'myapi']);

        $this->getJson('/myapi');

        $this->assertDatabaseHas('url_access_logs', [
            'short_url'        => 'myapi',
            'http_method'      => 'GET',
            'response_status'  => 401,
            'failure_reason'   => 'missing_token',
            'item_short_id'    => null,
            'response_payload' => null,
        ]);
    }

    public function test_invalid_token_logs_auth_failure_with_reason(): void
    {
        ItemShort::factory()->create([
            'short_url'   => 'myapi',
            'short_token' => 'correct-token',
        ]);

        $this->withToken('wrong-token')->getJson('/myapi');

        $this->assertDatabaseHas('url_access_logs', [
            'short_url'       => 'myapi',
            'failure_reason'  => 'invalid_token',
            'response_status' => 401,
        ]);
    }

    public function test_expired_token_logs_auth_failure_with_reason(): void
    {
        ItemShort::factory()->expired()->create([
            'short_url'   => 'myapi',
            'short_token' => 'expired-token',
        ]);

        $this->withToken('expired-token')->getJson('/myapi');

        $this->assertDatabaseHas('url_access_logs', [
            'short_url'       => 'myapi',
            'failure_reason'  => 'expired',
            'response_status' => 401,
        ]);
    }

    public function test_disallowed_method_logs_auth_failure_with_reason(): void
    {
        ItemShort::factory()->create([
            'short_url'    => 'readonly-api',
            'short_token'  => 'valid-token',
            'allow_method' => ['GET'],
        ]);

        $this->withToken('valid-token')->postJson('/readonly-api', []);

        $this->assertDatabaseHas('url_access_logs', [
            'short_url'       => 'readonly-api',
            'failure_reason'  => 'method_not_allowed',
            'response_status' => 405,
        ]);
    }

    // -------------------------------------------------------------------------
    // Successful forward logging
    // -------------------------------------------------------------------------

    public function test_successful_forward_creates_log_entry(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
        ]);

        ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'myapi',
            'short_token'   => 'valid-token',
        ]);

        Http::fake(['api.example.com' => Http::response(['ok' => true], 200)]);

        $this->withToken('valid-token')->getJson('/myapi');

        $this->assertDatabaseHas('url_access_logs', [
            'short_url'       => 'myapi',
            'http_method'     => 'GET',
            'response_status' => 200,
            'failure_reason'  => null,
        ]);
    }

    public function test_successful_forward_captures_response_payload(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'myapi',
            'short_token'   => 'valid-token',
        ]);

        Http::fake(['api.example.com' => Http::response(['user' => 'john'], 200)]);

        $this->withToken('valid-token')->getJson('/myapi');

        $log = UrlAccessLog::where('item_short_id', $item->id)->first();
        $this->assertNotNull($log);
        $this->assertNotNull($log->response_payload);
        $this->assertStringContainsString('john', $log->response_payload);
    }

    public function test_successful_forward_records_duration_ms(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'myapi',
            'short_token'   => 'valid-token',
        ]);

        Http::fake(['api.example.com' => Http::response([], 200)]);

        $this->withToken('valid-token')->getJson('/myapi');

        $log = UrlAccessLog::where('item_short_id', $item->id)->first();
        $this->assertNotNull($log);
        $this->assertNotNull($log->duration_ms);
        $this->assertGreaterThanOrEqual(0, $log->duration_ms);
    }

    // -------------------------------------------------------------------------
    // sub_path extraction
    // -------------------------------------------------------------------------

    public function test_sub_path_is_extracted_and_logged(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'myapi',
            'short_token'   => 'valid-token',
        ]);

        Http::fake(['api.example.com/*' => Http::response([], 200)]);

        $this->withToken('valid-token')->getJson('/myapi/users/42');

        $this->assertDatabaseHas('url_access_logs', [
            'item_short_id' => $item->id,
            'short_url'     => 'myapi',
            'sub_path'      => 'users/42',
        ]);
    }

    public function test_sub_path_is_null_when_no_segment_follows_short_code(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'myapi',
            'short_token'   => 'valid-token',
        ]);

        Http::fake(['api.example.com' => Http::response([], 200)]);

        $this->withToken('valid-token')->getJson('/myapi');

        $this->assertDatabaseHas('url_access_logs', [
            'item_short_id' => $item->id,
            'sub_path'      => null,
        ]);
    }

    public function test_auth_failure_sub_path_is_recorded(): void
    {
        ItemShort::factory()->create([
            'short_url'   => 'myapi',
            'short_token' => 'correct',
        ]);

        $this->withToken('wrong')->getJson('/myapi/orders/5');

        $this->assertDatabaseHas('url_access_logs', [
            'short_url'      => 'myapi',
            'sub_path'       => 'orders/5',
            'failure_reason' => 'invalid_token',
        ]);
    }

    // -------------------------------------------------------------------------
    // schema_payload_id linkage
    // -------------------------------------------------------------------------

    public function test_log_links_schema_payload_id_when_matching_schema_exists(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'myapi',
            'short_token'   => 'valid-token',
        ]);

        $schema = SchemaPayload::factory()->mockEnabled()->create([
            'item_short_id' => $item->id,
            'sub_path'      => 'bla_bla_bla',
            'http_method'   => 'GET',
        ]);

        Http::fake(['api.example.com/*' => Http::response(['data' => true], 200)]);

        $this->withToken('valid-token')->getJson('/myapi/bla_bla_bla');

        $this->assertDatabaseHas('url_access_logs', [
            'item_short_id'     => $item->id,
            'sub_path'          => 'bla_bla_bla',
            'schema_payload_id' => $schema->id,
        ]);
    }

    public function test_log_schema_payload_id_is_null_when_no_schema_exists(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'myapi',
            'short_token'   => 'valid-token',
        ]);

        Http::fake(['api.example.com/*' => Http::response([], 200)]);

        $this->withToken('valid-token')->getJson('/myapi/unknown_path');

        $this->assertDatabaseHas('url_access_logs', [
            'item_short_id'     => $item->id,
            'sub_path'          => 'unknown_path',
            'schema_payload_id' => null,
        ]);
    }

    public function test_schema_payload_not_linked_when_method_does_not_match(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'myapi',
            'short_token'   => 'valid-token',
        ]);

        // Schema exists for GET only, but we send POST
        SchemaPayload::factory()->create([
            'item_short_id' => $item->id,
            'sub_path'      => 'resource',
            'http_method'   => 'GET',
        ]);

        Http::fake(['api.example.com/*' => Http::response([], 201)]);

        $this->withToken('valid-token')->postJson('/myapi/resource');

        $this->assertDatabaseHas('url_access_logs', [
            'item_short_id'     => $item->id,
            'sub_path'          => 'resource',
            'http_method'       => 'POST',
            'schema_payload_id' => null,
        ]);
    }

    // -------------------------------------------------------------------------
    // Gateway 502 / connection error logging
    // -------------------------------------------------------------------------

    public function test_connection_error_logs_502_status(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'myapi',
            'short_token'   => 'valid-token',
        ]);

        Http::fake([
            'api.example.com' => function () {
                throw new \Illuminate\Http\Client\ConnectionException('Connection refused');
            },
        ]);

        $this->withToken('valid-token')->getJson('/myapi');

        $this->assertDatabaseHas('url_access_logs', [
            'item_short_id'   => $item->id,
            'response_status' => 502,
            'failure_reason'  => null,
        ]);
    }

    // -------------------------------------------------------------------------
    // Query string recording
    // -------------------------------------------------------------------------

    public function test_query_string_is_recorded_in_log(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://api.example.com',
        ]);

        ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'myapi',
            'short_token'   => 'valid-token',
        ]);

        Http::fake(['api.example.com*' => Http::response([], 200)]);

        $this->withToken('valid-token')->getJson('/myapi?page=2&limit=10');

        $log = UrlAccessLog::where('short_url', 'myapi')->first();
        $this->assertNotNull($log);
        $this->assertStringContainsString('page=2', $log->query_string ?? '');
        $this->assertStringContainsString('limit=10', $log->query_string ?? '');
    }

    // -------------------------------------------------------------------------
    // Log count sanity — one log per request
    // -------------------------------------------------------------------------

    // -------------------------------------------------------------------------
    // /api prefix route testing (e.g., /api/sikadu-pmb/master-program-studi)
    // -------------------------------------------------------------------------

    public function test_api_prefix_route_forwards_correctly(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url'   => 'https://sikadu2.unwahas.ac.id/api',
            'original_token' => 'upstream-sikadu-token',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'sikadu-pmb',
            'short_token'   => 'client-pmb-token',
        ]);

        Http::fake([
            'https://sikadu2.unwahas.ac.id/api/master-program-studi*' => Http::response([
                'status' => 'success',
                'data'   => [['id' => '123', 'nama_program_studi' => 'Pendidikan Agama Islam']],
            ], 200),
        ]);

        $response = $this->withToken('client-pmb-token')
            ->getJson('/api/sikadu-pmb/master-program-studi');

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.0.nama_program_studi', 'Pendidikan Agama Islam');

        // Verify that the upstream received the master original_token
        Http::assertSent(function ($request) {
            return str_contains($request->url(), 'sikadu2.unwahas.ac.id/api/master-program-studi')
                && $request->hasHeader('Authorization', 'Bearer upstream-sikadu-token');
        });

        // Verify log recorded
        $this->assertDatabaseHas('url_access_logs', [
            'short_url'       => 'sikadu-pmb',
            'sub_path'        => 'master-program-studi',
            'response_status' => 200,
            'item_short_id'   => $item->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // Mock schema response serving
    // -------------------------------------------------------------------------

    public function test_serves_mock_response_when_schema_payload_is_ready(): void
    {
        $master = MasterUrl::factory()->create([
            'original_url' => 'https://sikadu2.unwahas.ac.id/api',
        ]);

        $item = ItemShort::factory()->create([
            'master_url_id' => $master->id,
            'short_url'     => 'sikadu-pmb',
            'short_token'   => 'client-pmb-token',
        ]);

        SchemaPayload::factory()->mockEnabled()->create([
            'item_short_id'    => $item->id,
            'sub_path'         => 'master-program-studi',
            'http_method'      => 'GET',
            'mock_status_code' => 200,
            'mock_response'    => [
                'status' => 'success',
                'data'   => [['id' => 'mock-id-1', 'nama_program_studi' => 'Teknik Informatika (Mocked)']],
            ],
        ]);

        // No Http::fake needed because mock intercepts and prevents upstream call
        $response = $this->withToken('client-pmb-token')
            ->getJson('/api/sikadu-pmb/master-program-studi');

        $response->assertOk()
            ->assertHeader('X-Mock-Response', 'true')
            ->assertJsonPath('data.0.nama_program_studi', 'Teknik Informatika (Mocked)');

        $this->assertDatabaseHas('url_access_logs', [
            'short_url'       => 'sikadu-pmb',
            'sub_path'        => 'master-program-studi',
            'response_status' => 200,
        ]);
    }
}
