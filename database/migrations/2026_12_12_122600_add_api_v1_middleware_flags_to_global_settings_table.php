<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('global_settings', function (Blueprint $table): void {
            $table->boolean('is_api_v1_schema_enabled')->default(true)->after('cache_ttl_seconds');
            $table->boolean('is_api_v1_log_enabled')->default(true)->after('is_api_v1_schema_enabled');
            $table->boolean('is_api_v1_cache_enabled')->default(true)->after('is_api_v1_log_enabled');
        });
    }

    public function down(): void
    {
        Schema::table('global_settings', function (Blueprint $table): void {
            $table->dropColumn([
                'is_api_v1_schema_enabled',
                'is_api_v1_log_enabled',
                'is_api_v1_cache_enabled',
            ]);
        });
    }
};
