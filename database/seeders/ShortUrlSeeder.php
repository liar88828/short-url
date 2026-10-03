<?php

namespace Database\Seeders;

use App\Models\ShortUrl;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ShortUrlSeeder extends Seeder
{
    /**
     * Seed sample Short URL / API Gateway entries.
     */
    public function run(): void
    {
        $entries = [
            [
                'name' => 'API Data Mahasiswa',
                'short_code' => 'mahasiswa',
                'original_url' => 'https://sistem-rahasia.test/api/mahasiswa',
                'url_token' => Str::random(40),
                'api_token' => Str::random(40),
                'expired_at' => null,
            ],
            [
                'name' => 'API Absensi',
                'short_code' => 'absensi',
                'original_url' => 'https://sistem-rahasia.test/api/absensi',
                'url_token' => Str::random(40),
                'api_token' => Str::random(40),
                'expired_at' => now()->addMonths(6),
            ],
            [
                'name' => 'API Nilai',
                'short_code' => 'nilai',
                'original_url' => 'https://sistem-rahasia.test/api/nilai',
                'url_token' => Str::random(40),
                'api_token' => Str::random(40),
                'expired_at' => now()->addYear(),
            ],
            [
                'name' => 'API Laporan (Expired)',
                'short_code' => 'laporan',
                'original_url' => 'https://sistem-rahasia.test/api/laporan',
                'url_token' => Str::random(40),
                'api_token' => Str::random(40),
                'expired_at' => now()->subDay(),
            ],
        ];

        foreach ($entries as $entry) {
            ShortUrl::firstOrCreate(
                ['short_code' => $entry['short_code']],
                $entry
            );
        }

        $this->command->table(
            ['Name', 'Short Code', 'URL Token', 'Expires'],
            ShortUrl::all()->map(fn ($s) => [
                $s->name,
                '/'.$s->short_code,
                $s->url_token,
                $s->expired_at?->format('d M Y') ?? '—',
            ])->toArray()
        );
    }
}
