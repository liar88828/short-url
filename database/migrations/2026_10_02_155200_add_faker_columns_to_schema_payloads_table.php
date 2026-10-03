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
        Schema::table('schema_payloads', function (Blueprint $table) {
            if (! Schema::hasColumn('schema_payloads', 'use_faker')) {
                $table->boolean('use_faker')->default(false)->after('is_mock_enabled');
            }
            if (! Schema::hasColumn('schema_payloads', 'mock_faker')) {
                $table->json('mock_faker')->nullable()->after('use_faker');
            }
            if (! Schema::hasColumn('schema_payloads', 'faker_definition_id')) {
                $table->foreignId('faker_definition_id')->nullable()->after('mock_faker')->constrained('faker_definitions')->nullOnDelete();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('schema_payloads', function (Blueprint $table) {
            if (Schema::hasColumn('schema_payloads', 'faker_definition_id')) {
                $table->dropForeign(['faker_definition_id']);
                $table->dropColumn('faker_definition_id');
            }
            if (Schema::hasColumn('schema_payloads', 'mock_faker')) {
                $table->dropColumn('mock_faker');
            }
            if (Schema::hasColumn('schema_payloads', 'use_faker')) {
                $table->dropColumn('use_faker');
            }
        });
    }
};
