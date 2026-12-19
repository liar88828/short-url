<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('firebase_uid')->nullable()->unique()->after('uuid');
            $table->timestamp('firebase_linked_at')->nullable()->after('firebase_uid');
        });

        Schema::create('qr_login_sessions', function (Blueprint $table): void {
            $table->id();
            $table->string('token', 80)->unique();
            $table->string('status', 20)->default('pending')->index();
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->string('device_id')->nullable();
            $table->string('web_ip', 45)->nullable();
            $table->text('web_user_agent')->nullable();
            $table->string('web_browser')->nullable();
            $table->timestamp('scanned_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('consumed_at')->nullable();
            $table->timestamp('expires_at')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('qr_login_sessions');

        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique(['firebase_uid']);
            $table->dropColumn(['firebase_uid', 'firebase_linked_at']);
        });
    }
};
