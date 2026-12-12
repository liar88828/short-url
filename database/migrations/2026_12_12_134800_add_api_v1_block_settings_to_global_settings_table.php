<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('global_settings', function (Blueprint $table): void {
            $table->boolean('is_api_v1_block_enabled')->default(true)->after('api_v1_cache_ttl_seconds');
            $table->unsignedInteger('api_v1_block_max_errors')->default(1)->after('is_api_v1_block_enabled');
            $table->unsignedInteger('api_v1_block_duration_seconds')->default(300)->after('api_v1_block_max_errors');
        });
    }

    public function down(): void
    {
        Schema::table('global_settings', function (Blueprint $table): void {
            $table->dropColumn([
                'is_api_v1_block_enabled',
                'api_v1_block_max_errors',
                'api_v1_block_duration_seconds',
            ]);
        });
    }
};
