<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Normalize the relationship between url_access_logs and schema_payloads:
 *
 * Problem (duplicated columns):
 *   - url_access_logs.sub_path     → duplicates schema_payloads.sub_path
 *   - url_access_logs.http_method  → duplicates schema_payloads.http_method
 *   - url_access_logs.item_short_id → duplicates schema_payloads.item_short_id
 *
 * Solution:
 *   - Keep url_access_logs.schema_payload_id (single link to the payload)
 *   - Keep url_access_logs.item_short_id for direct ownership queries
 *     (logs must survive when no schema payload matched the request)
 *   - Remove url_access_logs.sub_path     (get it via schema_payload.sub_path)
 *   - Remove url_access_logs.http_method  (get it via schema_payload.http_method)
 *
 * Per-request data (request_path, query_string, target_url, response_*,
 * duration_ms, ip_address, user_agent) is kept: it records what actually
 * happened and is not derivable from schema_payloads.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('url_access_logs', function (Blueprint $table) {
            if (Schema::hasColumn('url_access_logs', 'sub_path')) {
                $table->dropColumn('sub_path');
            }
            if (Schema::hasColumn('url_access_logs', 'http_method')) {
                $table->dropColumn('http_method');
            }
        });
    }

    public function down(): void
    {
        Schema::table('url_access_logs', function (Blueprint $table) {
            if (! Schema::hasColumn('url_access_logs', 'sub_path')) {
                $table->string('sub_path')->nullable()->after('short_url');
            }
            if (! Schema::hasColumn('url_access_logs', 'http_method')) {
                $table->string('http_method', 10)->default('GET')->after('sub_path');
            }
        });
    }
};
