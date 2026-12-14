<?php

namespace Tests\Unit\Services;

use App\Models\GlobalSetting;
use App\Models\RequestTrace;
use App\Services\TraceCollector;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class TraceCollectorTest extends TestCase
{
    use RefreshDatabase;

    public function test_trace_collector_records_request_sql_http_and_custom_spans(): void
    {
        GlobalSetting::current()->update([
            'observability_slow_query_ms' => 50,
            'observability_trace_retention_limit' => 500,
        ]);

        $collector = new TraceCollector;
        $request = Request::create('/api/v1/users', 'GET', [], [], [], [
            'HTTP_X_TRACE_ID' => 'custom_trace-123!@#',
            'REMOTE_ADDR' => '127.0.0.1',
        ]);

        $this->assertFalse($collector->isActive());
        $collector->start($request);

        $this->assertTrue($collector->isActive());
        $this->assertSame('custom_trace-123', $collector->getTraceId());

        $collector->recordDbQuery('SELECT * FROM users WHERE id = 1', 75.5, 'sqlite');
        $collector->recordDbQuery('INSERT INTO request_traces VALUES (1)', 2.0, 'sqlite'); // ignored internal table

        $collector->startHttpClient('req-1', 'POST', 'https://upstream.test/api/sync');
        $collector->finishHttpClient('req-1', 'POST', 'https://upstream.test/api/sync', 200);

        $collector->addSpan('cache', 'Cache::get hit', 1.2, 0.5, 'ok', ['key' => 'users']);

        $response = new Response('{"ok":true}', 200);
        $collector->finish($request, $response);

        $this->assertFalse($collector->isActive());

        /** @var RequestTrace|null $trace */
        $trace = RequestTrace::query()->where('trace_id', 'custom_trace-123')->first();
        $this->assertNotNull($trace);
        $this->assertSame('api-v1', $trace->service_name);
        $this->assertSame(1, $trace->sql_count);
        $this->assertSame(1, $trace->http_client_count);
        $this->assertFalse($trace->is_error);

        // http.server + controller + 1 db.query + 1 http.client + 1 cache
        $this->assertSame(5, $trace->spans()->count());
        $dbSpan = $trace->spans()->where('component', 'db.query')->first();
        $this->assertNotNull($dbSpan);
        $this->assertSame('warning', $dbSpan->status);
    }

    public function test_trace_collector_marks_exception_traces_as_errors(): void
    {
        $collector = new TraceCollector;
        $request = Request::create('/sso/clients', 'POST');
        $collector->start($request);

        $collector->startHttpClient('req-err', 'GET', 'https://down.test/health');
        $collector->finishHttpClient('req-err', 'GET', 'https://down.test/health', null, 'Connection timed out');

        $collector->finish($request, new Response('', 500), new RuntimeException('Boom'));

        $trace = RequestTrace::query()->where('trace_id', $collector->getTraceId())->first();
        $this->assertNotNull($trace);
        $this->assertTrue($trace->is_error);
        $this->assertSame('Boom', $trace->error_message);
        $this->assertSame('sso-oauth', $trace->service_name);
    }
}
