<?php

namespace Database\Seeders;

use App\Models\ItemShort;
use App\Models\MasterUrl;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class MasterUrlSeeder extends Seeder
{
    /**
     * Seed sample Master URLs with Item Short URLs.
     */
    public function run(): void
    {
        $masters = [
            [
                'original_name' => 'Sistem Akademik (SIAKAD)',
                'original_url' => 'https://siakad.internal.univ.ac.id/api/v1',
                'original_token' => Str::random(40),
                'items' => [
                    [
                        'short_name' => 'Gateway Mahasiswa Magang',
                        'short_url' => 'siakad-mahasiswa',
                        'short_token' => Str::random(40),
                        'allow_method' => ['GET', 'POST', 'PUT', 'DELETE'],
                        'expired_at' => null,
                    ],
                    [
                        'short_name' => 'Gateway Absensi Harian (Read Only)',
                        'short_url' => 'siakad-absensi',
                        'short_token' => Str::random(40),
                        'allow_method' => ['GET'],
                        'expired_at' => now()->addMonths(6),
                    ],
                ],
            ],
            [
                'original_name' => 'Sistem Keuangan & Pembayaran',
                'original_url' => 'https://finance-api.corp.internal/v2',
                'original_token' => Str::random(40),
                'items' => [
                    [
                        'short_name' => 'Inquiry Tagihan Mahasiswa',
                        'short_url' => 'finance-tagihan',
                        'short_token' => Str::random(40),
                        'allow_method' => ['GET', 'POST'],
                        'expired_at' => now()->addYear(),
                    ],
                    [
                        'short_name' => 'Laporan Kas (Expired Demo)',
                        'short_url' => 'finance-laporan-old',
                        'short_token' => Str::random(40),
                        'allow_method' => ['GET'],
                        'expired_at' => now()->subDay(),
                    ],
                ],
            ],
        ];

        foreach ($masters as $m) {
            $items = $m['items'];
            unset($m['items']);

            $master = MasterUrl::create($m);

            foreach ($items as $item) {
                $item['master_url_id'] = $master->id;
                ItemShort::create($item);
            }
        }
    }
}
