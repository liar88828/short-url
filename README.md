# Short URL Gateway Integration

## Overview

Short URL Gateway berfungsi sebagai **API Gateway** antara **Sistem
Mahasiswa** dan **Sistem Rahasia**.

### Keuntungan

-   Menyembunyikan alamat asli API Sistem Rahasia.
-   Menyembunyikan `api_token` Sistem Rahasia.
-   Seluruh request menggunakan satu endpoint Gateway.
-   Gateway melakukan autentikasi ke Sistem Rahasia.
-   Perubahan alamat API atau token cukup dilakukan pada Gateway tanpa
    mengubah Sistem Mahasiswa.

------------------------------------------------------------------------

# Arsitektur

``` text
┌──────────────────────┐
│ Sistem Mahasiswa     │
└──────────┬───────────┘
           │
           │ HTTP Request
           │ Authorization : Bearer <url_token>
           ▼
┌──────────────────────────────┐
│ Short URL Gateway            │
├──────────────────────────────┤
│ ✓ Validasi url_token         │
│ ✓ Cari short_code            │
│ ✓ Ganti Authorization        │
│ ✓ Forward Request            │
└──────────┬───────────────────┘
           │
           │ Authorization : Bearer <api_token>
           ▼
┌──────────────────────────────┐
│ Sistem Rahasia               │
└──────────────────────────────┘
```

# Data Short URL

``` php
[
    'name'         => 'API Data Mahasiswa',
    'short_code'   => 'mahasiswa',
    'original_url' => 'https://sistem-rahasia.test/api/mahasiswa',
    'url_token'    => 'xxxxxxxxxxxxxxxx',
    'api_token'    => 'yyyyyyyyyyyyyyyy',
    'expired_at'   => null,
]
```

  -----------------------------------------------------------------------
  Field                               Fungsi
  ----------------------------------- -----------------------------------
  short_code                          Prefix endpoint Gateway

  original_url                        Endpoint asli Sistem Rahasia

  url_token                           Token yang digunakan Sistem
                                      Mahasiswa untuk mengakses Gateway

  api_token                           Token yang digunakan Gateway untuk
                                      mengakses Sistem Rahasia

  expired_at                          Masa berlaku URL
  -----------------------------------------------------------------------

# Konfigurasi

## .env

``` env
SHORT_URL_BASE_URL=http://short-url.test
SHORT_URL_TOKEN=your_url_token
```

## config/services.php

``` php
'short_url' => [
    'base_url' => env('SHORT_URL_BASE_URL'),
    'token'    => env('SHORT_URL_TOKEN'),
],
```

# Contoh Implementasi Controller

``` php
<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class MahasiswaController extends Controller
{
    public function profile(Request $request)
    {
        $response = Http::withToken(config('services.short_url.token'))
            ->acceptJson()
            ->get(
                config('services.short_url.base_url') . '/mahasiswa/profile',
                ['id' => $request->id]
            );

        return response()->json($response->json(), $response->status());
    }

    public function login(Request $request)
    {
        $response = Http::withToken(config('services.short_url.token'))
            ->acceptJson()
            ->post(
                config('services.short_url.base_url') . '/mahasiswa/login',
                $request->all()
            );

        return response()->json($response->json(), $response->status());
    }

    public function update(Request $request, string $id)
    {
        $response = Http::withToken(config('services.short_url.token'))
            ->acceptJson()
            ->put(
                config('services.short_url.base_url') . "/mahasiswa/profile/{$id}",
                $request->all()
            );

        return response()->json($response->json(), $response->status());
    }

    public function destroy(string $id)
    {
        $response = Http::withToken(config('services.short_url.token'))
            ->acceptJson()
            ->delete(
                config('services.short_url.base_url') . "/mahasiswa/profile/{$id}"
            );

        return response()->json($response->json(), $response->status());
    }
}
```

# Flow Detail

``` text
Sistem Mahasiswa
        │
        │ GET http://short-url.test/mahasiswa/profile?id=123
        │ Authorization: Bearer url_token
        ▼
Short URL Gateway
        │
        ├─ Validasi url_token
        ├─ Cari short_code = mahasiswa
        │
        ├─ original_url =
        │   https://sistem-rahasia.test/api/mahasiswa
        │
        ├─ Tambahkan subPath = profile
        ├─ Tambahkan query = ?id=123
        ├─ Ganti Authorization → api_token
        ▼
https://sistem-rahasia.test/api/mahasiswa/profile?id=123
        │
        │ Authorization: Bearer api_token
        ▼
Sistem Rahasia
        │
        ▼
Response JSON
        │
        ▼
Gateway
        │
        ▼
Sistem Mahasiswa
```
