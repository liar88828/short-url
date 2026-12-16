# Short URL Gateway Integration

## Overview

Short URL Gateway berfungsi sebagai **API Gateway** antara **Sistem Mahasiswa** dan **Sistem Rahasia**.

### Keuntungan

- Menyembunyikan alamat asli API Sistem Rahasia.
- Menyembunyikan `api_token` Sistem Rahasia.
- Seluruh request menggunakan satu endpoint Gateway.
- Gateway melakukan autentikasi ke Sistem Rahasia.
- Perubahan alamat API atau token cukup dilakukan pada Gateway tanpa mengubah Sistem Mahasiswa.

---

# Arsitektur

```text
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

---

# Data Short URL

Contoh data pada tabel `short_urls`

```php
[
    'name'         => 'API Data Mahasiswa',
    'short_code'   => 'mahasiswa',
    'original_url' => 'https://sistem-rahasia.test/api/mahasiswa',
    'url_token'    => 'xxxxxxxxxxxxxxxx',
    'api_token'    => 'yyyyyyyyyyyyyyyy',
    'expired_at'   => null,
]
```

## Keterangan

| Field          | Fungsi                                                        |
| -------------- | ------------------------------------------------------------- |
| `short_code`   | Prefix endpoint Gateway                                       |
| `original_url` | Endpoint asli Sistem Rahasia                                  |
| `url_token`    | Token yang digunakan Sistem Mahasiswa untuk mengakses Gateway |
| `api_token`    | Token yang digunakan Gateway untuk mengakses Sistem Rahasia   |
| `expired_at`   | Masa berlaku URL                                              |

---

# Flow Request

Misalkan Sistem Mahasiswa ingin mengambil data profil mahasiswa.

Request dari Sistem Mahasiswa:

```http
GET http://short-url.test/mahasiswa/profile?id=123

Authorization: Bearer url_token
```

Gateway akan:

1. Memvalidasi `url_token`
2. Mencari `short_code = mahasiswa`
3. Mengambil `original_url`
4. Menambahkan `subPath`
5. Menambahkan Query String
6. Mengganti Authorization menjadi `api_token`
7. Forward request ke Sistem Rahasia

Request yang diteruskan Gateway:

```http
GET https://sistem-rahasia.test/api/mahasiswa/profile?id=123

Authorization: Bearer api_token
```

Response dari Sistem Rahasia akan diteruskan kembali ke Sistem Mahasiswa tanpa perubahan.

---

# Mapping URL

| Sistem Mahasiswa                 | Sistem Rahasia                       |
| -------------------------------- | ------------------------------------ |
| GET `/mahasiswa/profile`         | GET `/api/mahasiswa/profile`         |
| POST `/mahasiswa/login`          | POST `/api/mahasiswa/login`          |
| PUT `/mahasiswa/profile/{id}`    | PUT `/api/mahasiswa/profile/{id}`    |
| DELETE `/mahasiswa/profile/{id}` | DELETE `/api/mahasiswa/profile/{id}` |

---

# Implementasi di Sistem Mahasiswa

## Konfigurasi

### .env

```env
SHORT_URL_BASE_URL=http://short-url.test
SHORT_URL_TOKEN=your_url_token
```

### config/services.php

```php
'short_url' => [
    'base_url' => env('SHORT_URL_BASE_URL'),
    'token'    => env('SHORT_URL_TOKEN'),
],
```

---

# Contoh Implementasi Controller

```php
<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class MahasiswaController extends Controller
{
    /**
     * GET
     * GET /mahasiswa/profile?id=123
     */
    public function profile(Request $request)
    {
        $response = Http::withToken(config('services.short_url.token'))
            ->acceptJson()
            ->get(
                config('services.short_url.base_url') . '/mahasiswa/profile',
                [
                    'id' => $request->id,
                ]
            );

        return response()->json(
            $response->json(),
            $response->status()
        );
    }

    /**
     * POST
     * POST /mahasiswa/login
     */
    public function login(Request $request)
    {
        $response = Http::withToken(config('services.short_url.token'))
            ->acceptJson()
            ->post(
                config('services.short_url.base_url') . '/mahasiswa/login',
                $request->all()
            );

        return response()->json(
            $response->json(),
            $response->status()
        );
    }

    /**
     * PUT
     * PUT /mahasiswa/profile/{id}
     */
    public function update(Request $request, string $id)
    {
        $response = Http::withToken(config('services.short_url.token'))
            ->acceptJson()
            ->put(
                config('services.short_url.base_url') . "/mahasiswa/profile/{$id}",
                $request->all()
            );

        return response()->json(
            $response->json(),
            $response->status()
        );
    }

    /**
     * DELETE
     * DELETE /mahasiswa/profile/{id}
     */
    public function destroy(string $id)
    {
        $response = Http::withToken(config('services.short_url.token'))
            ->acceptJson()
            ->delete(
                config('services.short_url.base_url') . "/mahasiswa/profile/{$id}"
            );

        return response()->json(
            $response->json(),
            $response->status()
        );
    }
}
```

---

# Flow Detail

```text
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

## Penjelasan Flow

1. **Sistem Mahasiswa** mengirim request ke **Short URL Gateway** menggunakan `short_code` (`mahasiswa`) dan `url_token`.

2. **Short URL Gateway** menjalankan middleware `ValidateUrlToken` untuk:

    - Memvalidasi `url_token`.
    - Memastikan `short_code` tersedia.
    - Memastikan URL belum kedaluwarsa (`expired_at`).

3. Gateway mengambil konfigurasi berdasarkan `short_code`.

```text
short_code   : mahasiswa
original_url : https://sistem-rahasia.test/api/mahasiswa
api_token    : ****************
```

4. Gateway membangun URL tujuan:

```text
original_url
+ subPath
+ query string
```

Hasil:

```text
https://sistem-rahasia.test/api/mahasiswa/profile?id=123
```

5. Gateway mengganti Authorization.

**Request dari Sistem Mahasiswa**

```http
Authorization: Bearer url_token
```

**Request ke Sistem Rahasia**

```http
Authorization: Bearer api_token
```

6. Sistem Rahasia memproses request menggunakan `api_token`.

7. Gateway meneruskan **status code**, **response body**, dan **header** kembali ke Sistem Mahasiswa.

---

# Ringkasan

- Sistem Mahasiswa hanya mengetahui:

    - Base URL Gateway
    - `short_code`
    - `url_token`

- Gateway mengetahui:

    - `original_url`
    - `api_token`

- Sistem Rahasia hanya menerima request dari Gateway menggunakan `api_token`.

Dengan arsitektur ini, alamat API dan token Sistem Rahasia tetap aman serta tidak pernah diekspos ke aplikasi client.
