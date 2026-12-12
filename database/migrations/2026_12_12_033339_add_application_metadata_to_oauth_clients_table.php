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
        Schema::table('oauth_clients', function (Blueprint $table) {
            $table->string('description', 500)->nullable()->after('name');
            $table->text('encrypted_secret')->nullable()->after('secret');
            $table->boolean('require_registration')->default(false)->after('skip_authorization');
            $table->string('origin_url', 2048)->nullable()->after('redirect_uris');
            $table->string('logout_url', 2048)->nullable()->after('origin_url');
            $table->string('redirect_path', 500)->nullable()->after('logout_url');
            $table->string('logo_path', 2048)->nullable()->after('redirect_path');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('oauth_clients', function (Blueprint $table) {
            $table->dropColumn([
                'description',
                'encrypted_secret',
                'require_registration',
                'origin_url',
                'logout_url',
                'redirect_path',
                'logo_path',
            ]);
        });
    }
};
