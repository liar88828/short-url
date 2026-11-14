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
        Schema::create('schema_payloads', function (Blueprint $table) {
            $table->id();

            // Which short URL item this schema belongs to
            $table->foreignId('item_short_id')->constrained('item_shorts')->cascadeOnDelete();

            // The sub-path segment that triggered this schema (e.g. "bla_bla_bla")
            // Combined with item_short_id + http_method this uniquely identifies a schema endpoint
            $table->string('sub_path');
            $table->string('http_method', 10)->default('GET');  // which method this schema applies to

            // Admin-curated schema (JSON Schema format)
            $table->json('response_schema')->nullable();        // JSON Schema describing the expected response shape

            // Admin validation state
            $table->foreignId('validated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('validated_at')->nullable();

            // Discoverable — name for UI listing
            $table->string('label')->nullable();                // human-readable label for this schema
            $table->text('notes')->nullable();                  // admin notes / description
            $table->boolean('is_cache')->default(false);

            $table->timestamps();

            // A short URL item can have one schema definition per sub-path + method
            $table->unique(['item_short_id', 'sub_path', 'http_method'], 'schema_payloads_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('schema_payloads');
    }
};
