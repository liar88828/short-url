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
        Schema::table('users', function (Blueprint $table) {
            $table->uuid('uuid')->nullable()->unique()->after('id');
            $table->boolean('require_password_change')->default(false)->after('is_locked');
        });

        Schema::table('group_user', function (Blueprint $table) {
            $table->uuid('uuid')->nullable()->unique()->after('user_id');
        });

        Schema::table('sso_login_logs', function (Blueprint $table) {
            $table->string('oauth_client_id')->nullable()->change();
            $table->string('application_name')->nullable()->after('oauth_client_id');
            $table->string('status', 20)->default('SUCCESS')->after('ip_address');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('sso_login_logs', function (Blueprint $table) {
            $table->dropColumn(['application_name', 'status']);
        });

        Schema::table('group_user', function (Blueprint $table) {
            $table->dropUnique(['uuid']);
            $table->dropColumn('uuid');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['uuid']);
            $table->dropColumn(['uuid', 'require_password_change']);
        });
    }
};
