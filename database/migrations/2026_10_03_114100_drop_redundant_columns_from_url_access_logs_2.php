<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Normalize url_access_logs and faker_definitions around schema_payloads:
 *
 * Problem (duplicated columns):
 *   - url_access_logs.sub_path          → duplicates schema_payloads.sub_path
 *   - url_access_logs.http_method       → duplicates schema_payloads.http_method
 *   - url_access_logs.item_short_id     → duplicates schema_payloads.item_short_id
 *   - faker_definitions.item_short_id   → duplicates schema_payloads.item_short_id
 *
 * Solution:
 *   - Reach item_short_id, sub_path and http_method via the schema_payload relation
 *   - Remove url_access_logs.sub_path, http_method, item_short_id
 *   - Remove faker_definitions.item_short_id
 *
 * Per-request data (request_path, query_string, target_url, response_*,
 * duration_ms, ip_address, user_agent) is kept: it records what actually
 * happened and is not derivable from schema_payloads.
 */
return new class extends Migration
{
    public function up(): void
    {
        // faker_definitions.item_short_id (FK + column)
        if (Schema::hasColumn('faker_definitions', 'item_short_id')) {
            Schema::table('faker_definitions', function (Blueprint $table) {
                $table->dropConstrainedForeignId('item_short_id');
            });
        }

        // url_access_logs.item_short_id (FK + column)
        if (Schema::hasColumn('url_access_logs', 'item_short_id')) {
            Schema::table('url_access_logs', function (Blueprint $table) {
                $table->dropConstrainedForeignId('item_short_id');
            });
        }

        // url_access_logs.sub_path & http_method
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

        if (! Schema::hasColumn('url_access_logs', 'item_short_id')) {
            Schema::table('url_access_logs', function (Blueprint $table) {
                $table->foreignId('item_short_id')
                    ->nullable()
                    ->constrained('item_shorts')
                    ->nullOnDelete();
            });
        }

        if (! Schema::hasColumn('faker_definitions', 'item_short_id')) {
            Schema::table('faker_definitions', function (Blueprint $table) {
                $table->foreignId('item_short_id')
                    ->nullable()
                    ->constrained('item_shorts')
                    ->cascadeOnDelete();
            });
        }
    }
};
