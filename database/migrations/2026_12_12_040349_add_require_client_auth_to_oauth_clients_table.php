<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('oauth_clients', function (Blueprint $table) {
            $table->boolean('require_client_auth')->default(true)->after('encrypted_secret');
        });

        $rows = DB::table('oauth_clients')->get(['id', 'secret', 'encrypted_secret']);

        foreach ($rows as $row) {
            $hasSecret = is_string($row->secret) && $row->secret !== '';
            $updates = [
                'require_client_auth' => $hasSecret,
            ];

            if (! $hasSecret) {
                $plain = Str::random(40);
                $updates['secret'] = Hash::make($plain);
                $updates['encrypted_secret'] = Crypt::encryptString($plain);
            }

            DB::table('oauth_clients')
                ->where('id', $row->id)
                ->update($updates);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('oauth_clients', function (Blueprint $table) {
            $table->dropColumn('require_client_auth');
        });
    }
};
