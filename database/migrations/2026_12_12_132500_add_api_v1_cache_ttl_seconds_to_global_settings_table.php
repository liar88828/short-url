<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('global_settings', function (Blueprint $table): void {
            $table->unsignedInteger('api_v1_cache_ttl_seconds')->default(600)->after('is_api_v1_cache_enabled');
        });
    }

    public function down(): void
    {
        Schema::table('global_settings', function (Blueprint $table): void {
            $table->dropColumn('api_v1_cache_ttl_seconds');
        });
    }
};
