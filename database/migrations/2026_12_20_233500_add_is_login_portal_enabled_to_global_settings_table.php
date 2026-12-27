<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('global_settings', function (Blueprint $table): void {
            $table->boolean('is_login_portal_enabled')->default(true)->after('observability_metrics_snapshot_interval_seconds');
        });
    }

    public function down(): void
    {
        Schema::table('global_settings', function (Blueprint $table): void {
            $table->dropColumn('is_login_portal_enabled');
        });
    }
};
