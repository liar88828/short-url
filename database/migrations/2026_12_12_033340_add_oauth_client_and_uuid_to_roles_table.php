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
        Schema::table('roles', function (Blueprint $table) {
            $table->uuid('uuid')->nullable()->unique()->after('id');
            $table->foreignUuid('oauth_client_id')
                ->nullable()
                ->after('uuid')
                ->constrained('oauth_clients')
                ->cascadeOnDelete();

            $table->dropUnique('roles_name_unique');
            $table->dropUnique('roles_slug_unique');

            $table->unique(['oauth_client_id', 'name'], 'roles_client_name_unique');
            $table->unique(['oauth_client_id', 'slug'], 'roles_client_slug_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('roles', function (Blueprint $table) {
            $table->dropUnique('roles_client_name_unique');
            $table->dropUnique('roles_client_slug_unique');
            $table->dropConstrainedForeignId('oauth_client_id');
            $table->dropUnique(['uuid']);
            $table->dropColumn('uuid');

            $table->unique('name', 'roles_name_unique');
            $table->unique('slug', 'roles_slug_unique');
        });
    }
};
