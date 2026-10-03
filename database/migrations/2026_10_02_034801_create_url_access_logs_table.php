<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('url_access_logs', function (Blueprint $table) {
            $table->id();

            // Which short URL was accessed
            $table->foreignId('item_short_id')->nullable()->constrained('item_shorts')->nullOnDelete();
            $table->string('short_url', 100);                   // the short_url code used in the request
            $table->string('sub_path')->nullable();             // path segment after the base short URL e.g. "bla_bla_bla"

            // Request details
            $table->string('http_method', 10);                  // GET, POST, PUT, etc.
            $table->text('target_url')->nullable();             // resolved destination URL (null on auth fail)
            $table->text('request_path');                       // full incoming request path
            $table->text('query_string')->nullable();           // raw query string

            // Client info
            $table->string('ip_address', 45)->nullable();       // supports IPv6
            $table->text('user_agent')->nullable();

            // Outcome
            $table->smallInteger('response_status')->nullable(); // HTTP status returned to caller
            $table->longText('response_payload')->nullable();   // raw response body captured from upstream
            $table->string('failure_reason')->nullable();       // e.g. 'missing_token', 'expired', 'method_not_allowed'
            $table->unsignedInteger('duration_ms')->nullable(); // gateway round-trip duration in milliseconds

            // Schema linkage — populated when a matching SchemaPayload exists for this sub_path
            $table->foreignId('schema_payload_id')->nullable()->constrained('schema_payloads')->nullOnDelete();

            $table->timestamp('accessed_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('url_access_logs');
    }
};
