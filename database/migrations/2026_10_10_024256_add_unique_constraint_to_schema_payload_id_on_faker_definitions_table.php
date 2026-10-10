<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Remove duplicate faker_definitions for the same schema_payload_id (if any), keeping the latest
        $duplicates = DB::table('faker_definitions')
            ->whereNotNull('schema_payload_id')
            ->select('schema_payload_id', DB::raw('MAX(id) as max_id'), DB::raw('COUNT(*) as count'))
            ->groupBy('schema_payload_id')
            ->having('count', '>', 1)
            ->get();

        foreach ($duplicates as $duplicate) {
            DB::table('faker_definitions')
                ->where('schema_payload_id', $duplicate->schema_payload_id)
                ->where('id', '!=', $duplicate->max_id)
                ->delete();
        }

        Schema::table('faker_definitions', function (Blueprint $table) {
            $table->unique('schema_payload_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('faker_definitions', function (Blueprint $table) {
            $table->dropUnique(['schema_payload_id']);
        });
    }
};
