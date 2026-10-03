<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Normalize the relationship between faker_definitions and schema_payloads:
 *
 * Problem (circular dependency + duplicated columns):
 *   - schema_payloads.faker_definition_id  → FK to faker_definitions
 *   - faker_definitions.schema_payload_id  → FK to schema_payloads
 *   - faker_definitions.item_short_id      → duplicates schema_payloads.item_short_id
 *   - faker_definitions.sub_path           → duplicates schema_payloads.sub_path
 *   - faker_definitions.http_method        → duplicates schema_payloads.http_method
 *
 * Solution:
 *   - Keep ONE direction: faker_definitions → schema_payloads (via schema_payload_id)
 *   - Keep faker_definitions.item_short_id for direct ownership queries
 *   - Remove faker_definitions.sub_path    (get it via schema_payload.sub_path)
 *   - Remove faker_definitions.http_method (get it via schema_payload.http_method)
 *   - Remove schema_payloads.faker_definition_id  (eliminates circular dependency)
 */
return new class extends Migration
{
    public function up(): void
    {
        // 1. Drop schema_payloads.faker_definition_id FK + column
        //    (eliminates the circular dependency; ownership is tracked from faker_definitions side)
        if (Schema::hasColumn('schema_payloads', 'faker_definition_id')) {
            Schema::table('schema_payloads', function (Blueprint $table) {
                $table->dropConstrainedForeignId('faker_definition_id');
            });
        }

        // 2. Drop redundant sub_path & http_method from faker_definitions
        //    (these are already on schema_payloads; reach them via the schema_payload_id relation)
        Schema::table('faker_definitions', function (Blueprint $table) {
            if (Schema::hasColumn('faker_definitions', 'sub_path')) {
                $table->dropColumn('sub_path');
            }
            if (Schema::hasColumn('faker_definitions', 'http_method')) {
                $table->dropColumn('http_method');
            }
        });
    }

    public function down(): void
    {
        // Restore faker_definitions.sub_path + http_method
        Schema::table('faker_definitions', function (Blueprint $table) {
            if (! Schema::hasColumn('faker_definitions', 'sub_path')) {
                $table->string('sub_path')->nullable()->after('label');
            }
            if (! Schema::hasColumn('faker_definitions', 'http_method')) {
                $table->string('http_method', 10)->default('GET')->after('sub_path');
            }
        });

        // Restore schema_payloads.faker_definition_id
        if (! Schema::hasColumn('schema_payloads', 'faker_definition_id')) {
            Schema::table('schema_payloads', function (Blueprint $table) {
                $table->foreignId('faker_definition_id')
                    ->nullable()
                    ->after('mock_faker')
                    ->constrained('faker_definitions')
                    ->nullOnDelete();
            });
        }
    }
};
