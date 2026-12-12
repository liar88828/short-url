<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('global_settings', function (Blueprint $table): void {
            $table->boolean('is_observability_traces_enabled')->default(true)->after('api_v1_block_duration_seconds');
            $table->unsignedInteger('observability_trace_retention_limit')->default(2500)->after('is_observability_traces_enabled');
            $table->unsignedInteger('observability_slow_query_ms')->default(100)->after('observability_trace_retention_limit');
            $table->boolean('is_observability_metrics_snapshot_enabled')->default(true)->after('observability_slow_query_ms');
            $table->unsignedInteger('observability_metrics_snapshot_interval_seconds')->default(60)->after('is_observability_metrics_snapshot_enabled');
        });
    }

    public function down(): void
    {
        Schema::table('global_settings', function (Blueprint $table): void {
            $table->dropColumn([
                'is_observability_traces_enabled',
                'observability_trace_retention_limit',
                'observability_slow_query_ms',
                'is_observability_metrics_snapshot_enabled',
                'observability_metrics_snapshot_interval_seconds',
            ]);
        });
    }
};
