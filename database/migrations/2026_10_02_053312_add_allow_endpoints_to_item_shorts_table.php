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
        Schema::table('item_shorts', function (Blueprint $table) {
            $table->json('allow_endpoints')->nullable()->after('allow_method');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('item_shorts', function (Blueprint $table) {
            $table->dropColumn('allow_endpoints');
        });
    }
};
