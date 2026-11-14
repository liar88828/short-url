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
        $columns = [
            'mock_response',
            'mock_status_code',
            'is_mock_enabled',
            'use_faker',
            'mock_faker',
        ];

        $toDrop = array_values(array_filter(
            $columns,
            fn (string $column): bool => Schema::hasColumn('schema_payloads', $column)
        ));

        if ($toDrop !== []) {
            Schema::table('schema_payloads', function (Blueprint $table) use ($toDrop): void {
                $table->dropColumn($toDrop);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('schema_payloads', function (Blueprint $table): void {
            if (! Schema::hasColumn('schema_payloads', 'mock_response')) {
                $table->json('mock_response')->nullable()->after('response_schema');
            }

            if (! Schema::hasColumn('schema_payloads', 'mock_status_code')) {
                $table->smallInteger('mock_status_code')->default(200)->after('mock_response');
            }

            if (! Schema::hasColumn('schema_payloads', 'is_mock_enabled')) {
                $table->boolean('is_mock_enabled')->default(false)->after('mock_status_code');
            }

            if (! Schema::hasColumn('schema_payloads', 'use_faker')) {
                $table->boolean('use_faker')->default(false)->after('notes');
            }

            if (! Schema::hasColumn('schema_payloads', 'mock_faker')) {
                $table->json('mock_faker')->nullable()->after('is_cache');
            }
        });
    }
};
