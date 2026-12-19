<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('login_number_challenges', function (Blueprint $table): void {
            $table->id();
            $table->string('token', 80)->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('device_id', 120)->nullable();
            $table->unsignedTinyInteger('target_number');
            $table->json('options');
            $table->string('status', 20)->default('pending');
            $table->boolean('remember')->default(false);
            $table->string('web_ip', 45)->nullable();
            $table->string('web_browser', 120)->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('consumed_at')->nullable();
            $table->timestamp('expires_at');
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->string('fcm_token', 512)->nullable()->after('firebase_linked_at');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn('fcm_token');
        });

        Schema::dropIfExists('login_number_challenges');
    }
};
