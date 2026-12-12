<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('request_traces', function (Blueprint $table): void {
            $table->id();
            $table->string('trace_id', 64)->unique();
            $table->string('method', 16)->index();
            $table->string('path', 500)->index();
            $table->string('route_name', 191)->nullable();
            $table->string('service_name', 64)->default('web-app')->index();
            $table->unsignedSmallInteger('status_code')->index();
            $table->unsignedInteger('duration_ms')->index();
            $table->unsignedInteger('memory_peak_kb')->default(0);
            $table->unsignedInteger('sql_count')->default(0);
            $table->double('sql_duration_ms')->default(0);
            $table->unsignedInteger('http_client_count')->default(0);
            $table->string('ip_address', 45)->nullable();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->text('user_agent')->nullable();
            $table->boolean('is_error')->default(false)->index();
            $table->text('error_message')->nullable();
            $table->timestamp('started_at')->index();
        });

        Schema::create('trace_spans', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('request_trace_id')->constrained('request_traces')->cascadeOnDelete();
            $table->string('span_id', 32);
            $table->string('parent_span_id', 32)->nullable();
            $table->string('component', 64)->index();
            $table->string('operation', 255);
            $table->string('status', 32)->default('ok');
            $table->double('start_offset_ms')->default(0);
            $table->double('duration_ms')->default(0);
            $table->json('metadata')->nullable();
        });

        Schema::create('system_metric_snapshots', function (Blueprint $table): void {
            $table->id();
            $table->double('cpu_percent')->nullable();
            $table->double('memory_used_mb')->default(0);
            $table->double('memory_total_mb')->nullable();
            $table->double('php_memory_peak_mb')->default(0);
            $table->double('disk_used_percent')->default(0);
            $table->double('db_size_mb')->default(0);
            $table->double('requests_per_min')->default(0);
            $table->double('avg_latency_ms')->default(0);
            $table->double('error_rate_percent')->default(0);
            $table->timestamp('recorded_at')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_metric_snapshots');
        Schema::dropIfExists('trace_spans');
        Schema::dropIfExists('request_traces');
    }
};
