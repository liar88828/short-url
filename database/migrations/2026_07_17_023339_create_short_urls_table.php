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
        if (! Schema::hasTable('master_urls')) {
            Schema::create('master_urls', function (Blueprint $table) {
                $table->id();
                $table->string('original_name');
                $table->string('original_url');
                $table->string('original_token');
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('item_shorts')) {
            Schema::create('item_shorts', function (Blueprint $table) {
                $table->id();
                $table->foreignId('master_url_id')->constrained('master_urls')->cascadeOnDelete();
                $table->string('short_name');
                $table->string('short_url')->unique();
                $table->string('short_token')->unique();
                $table->json('allow_method')->nullable();
                $table->json('allow_endpoints')->nullable();

                $table->timestamp('expired_at')->nullable();
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('item_shorts');
        Schema::dropIfExists('master_urls');
        Schema::dropIfExists('short_urls');
    }
};
