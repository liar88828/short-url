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
        Schema::create('faker_definitions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_short_id')->constrained('item_shorts')->cascadeOnDelete();
            $table->foreignId('schema_payload_id')->nullable()->constrained('schema_payloads')->nullOnDelete();
            $table->string('label')->nullable();
            $table->string('sub_path')->nullable();
            $table->string('http_method', 10)->default('GET');
            $table->json('faker_fields');
            $table->text('php_code')->nullable();
            $table->json('sample_output')->nullable();
            $table->integer('item_count')->default(3);
            $table->boolean('is_array')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('faker_definitions');
    }
};
