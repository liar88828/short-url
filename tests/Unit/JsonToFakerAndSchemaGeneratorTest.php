<?php

namespace Tests\Unit;

use App\Services\FakerDefinitionService;
use Tests\TestCase;

class JsonToFakerAndSchemaGeneratorTest extends TestCase
{
    private FakerDefinitionService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = app(FakerDefinitionService::class);
    }

    /**
     * Test generating faker_fields, php_code, sample_output, and response_schema from single object payload.
     */
    public function test_generate_schema_1_example(): void
    {
        $dummyJson = <<<'JSON'
{
    "success": true,
    "message": "Data retrieved successfully",
    "data": {
        "id": 1042,
        "uuid": "7f3a9c2e-6b41-4d85-a012-9e8c7b6d5f43",
        "name": "Muhammad Rizky Pratama",
        "email": "rizky.pratama@example.com",
        "role": "admin",
        "is_active": true,
        "created_at": "2026-10-10T06:30:00.000000Z",
        "updated_at": "2026-10-10T06:30:00.000000Z"
    },
    "meta": {
        "timestamp": "2026-10-10T13:30:00+07:00",
        "version": "1.0.0",
        "request_id": "req_a82f91c7",
        "execution_time_ms": 42
    }
}
JSON;

        $this->assertJson($dummyJson);

        $result = $this->service->generateFromJson($dummyJson);

        // 1. Verify faker_fields structure
        $this->assertIsArray($result['faker_fields']);
        $this->assertNotEmpty($result['faker_fields']);

        $fieldKeys = array_column($result['faker_fields'], 'key');
        $this->assertContains('success', $fieldKeys);
        $this->assertContains('message', $fieldKeys);
        $this->assertContains('id', $fieldKeys);
        $this->assertContains('uuid', $fieldKeys);
        $this->assertContains('name', $fieldKeys);
        $this->assertContains('email', $fieldKeys);
        $this->assertContains('role', $fieldKeys);
        $this->assertContains('is_active', $fieldKeys);
        $this->assertContains('created_at', $fieldKeys);
        $this->assertContains('updated_at', $fieldKeys);
        $this->assertContains('timestamp', $fieldKeys);
        $this->assertContains('version', $fieldKeys);
        $this->assertContains('request_id', $fieldKeys);
        $this->assertContains('execution_time_ms', $fieldKeys);

        // Check parent_key hierarchy
        $fieldsByKey = [];
        foreach ($result['faker_fields'] as $f) {
            $fieldsByKey[$f['key']] = $f;
        }
        $this->assertSame('data', $fieldsByKey['email']['parent_key'] ?? null);
        $this->assertSame('meta', $fieldsByKey['version']['parent_key'] ?? null);

        // 2. Verify php_code generation
        $this->assertIsString($result['php_code']);
        $this->assertStringContainsString("'success'", $result['php_code']);
        $this->assertStringContainsString("'message'", $result['php_code']);
        $this->assertStringContainsString("'data'", $result['php_code']);
        $this->assertStringContainsString("'email'", $result['php_code']);
        $this->assertStringContainsString("'meta'", $result['php_code']);
        $this->assertStringContainsString("'version'", $result['php_code']);

        // 3. Verify sample_output structure and values
        $this->assertIsArray($result['sample_output']);
        $this->assertArrayHasKey('success', $result['sample_output']);
        $this->assertArrayHasKey('message', $result['sample_output']);
        $this->assertArrayHasKey('data', $result['sample_output']);
        $this->assertArrayHasKey('meta', $result['sample_output']);

        $this->assertIsArray($result['sample_output']['data']);
        $this->assertArrayHasKey('id', $result['sample_output']['data']);
        $this->assertArrayHasKey('uuid', $result['sample_output']['data']);
        $this->assertArrayHasKey('name', $result['sample_output']['data']);
        $this->assertArrayHasKey('email', $result['sample_output']['data']);
        $this->assertArrayHasKey('role', $result['sample_output']['data']);
        $this->assertArrayHasKey('is_active', $result['sample_output']['data']);

        $this->assertIsArray($result['sample_output']['meta']);
        $this->assertArrayHasKey('timestamp', $result['sample_output']['meta']);
        $this->assertArrayHasKey('version', $result['sample_output']['meta']);
        $this->assertArrayHasKey('request_id', $result['sample_output']['meta']);
        $this->assertArrayHasKey('execution_time_ms', $result['sample_output']['meta']);

        // 4. Verify response_schema inference
        $this->assertIsArray($result['response_schema']);
        $this->assertSame('object', $result['response_schema']['type']);
        $this->assertArrayHasKey('data', $result['response_schema']['properties']);
        $this->assertArrayHasKey('meta', $result['response_schema']['properties']);
    }

    /**
     * Test generating schema, multi-level loops, and mock data for e-commerce orders payload.
     */
    public function test_example(): void
    {
        $dummyJson = <<<'JSON'
{
    "success": true,
    "message": "Orders retrieved successfully",
    "data": [
        {
            "id": 501,
            "order_number": "ORD-20261010-001",
            "customer": {
                "id": 25,
                "name": "Andi Saputra",
                "email": "andi.saputra@example.com"
            },
            "items": [
                {
                    "product_id": 101,
                    "product_name": "Wireless Keyboard",
                    "quantity": 2,
                    "price": 275000,
                    "subtotal": 550000
                },
                {
                    "product_id": 205,
                    "product_name": "Wireless Mouse",
                    "quantity": 1,
                    "price": 150000,
                    "subtotal": 150000
                }
            ],
            "total": 700000,
            "currency": "IDR",
            "status": "processing",
            "payment": {
                "method": "bank_transfer",
                "status": "paid",
                "paid_at": "2026-10-10T08:15:30Z"
            },
            "shipping_address": {
                "street": "Jl. Pemuda No. 123",
                "city": "Semarang",
                "province": "Jawa Tengah",
                "postal_code": "50132",
                "country": "Indonesia"
            },
            "created_at": "2026-10-10T08:00:00Z",
            "updated_at": "2026-10-10T08:15:30Z"
        }
    ],
    "meta": {
        "current_page": 1,
        "per_page": 10,
        "total": 1,
        "last_page": 1
    }
}
JSON;

        $this->assertJson($dummyJson);

        $result = $this->service->generateFromJson($dummyJson);

        // 1. Verify faker_fields
        $this->assertIsArray($result['faker_fields']);
        $fieldKeys = array_column($result['faker_fields'], 'key');
        $this->assertContains('order_number', $fieldKeys);
        $this->assertContains('product_name', $fieldKeys);
        $this->assertContains('city', $fieldKeys);
        $this->assertContains('total', $fieldKeys);
        $this->assertContains('current_page', $fieldKeys);

        // 2. Verify php_code contains collect map loops
        $this->assertIsString($result['php_code']);
        $this->assertStringContainsString('collect(range(1, 10))->map(', $result['php_code']);
        $this->assertStringContainsString("'items'", $result['php_code']);
        $this->assertStringContainsString("'customer'", $result['php_code']);
        $this->assertStringContainsString("'payment'", $result['php_code']);

        // 3. Verify sample_output
        $this->assertIsArray($result['sample_output']);
        $this->assertArrayHasKey('data', $result['sample_output']);
        $this->assertIsArray($result['sample_output']['data']);
        $this->assertNotEmpty($result['sample_output']['data']);

        $firstOrder = $result['sample_output']['data'][0];
        $this->assertArrayHasKey('order_number', $firstOrder);
        $this->assertArrayHasKey('customer', $firstOrder);
        $this->assertArrayHasKey('items', $firstOrder);
        $this->assertIsArray($firstOrder['items']);
        $this->assertArrayHasKey('payment', $firstOrder);
        $this->assertArrayHasKey('shipping_address', $firstOrder);

        $this->assertArrayHasKey('meta', $result['sample_output']);
        $this->assertArrayHasKey('current_page', $result['sample_output']['meta']);

        // 4. Verify response_schema
        $this->assertIsArray($result['response_schema']);
        $this->assertSame('object', $result['response_schema']['type']);
        $this->assertSame('array', $result['response_schema']['properties']['data']['type'] ?? null);
    }

    public function test_example_2(): void
    {
        $dummyJson = <<<'JSON'
{
    "status": "success",
    "data": [
        {
            "id": "0192bca3-e904-7249-bdf3-e1a6a0abe0d0",
            "kode": "REG",
            "keterangan": "reg",
            "deleted_at": null,
            "created_at": "2024-10-24T03:48:31.000000Z",
            "updated_at": "2026-05-29T02:47:00.000000Z",
            "jenis_tagihan": "Perkuliahan",
            "account_id": "REG"
        },
        {
            "id": "0192bca3-e904-7249-bdf3-e1a6a0abe0d1",
            "kode": "WSD",
            "keterangan": "Biaya Wisuda",
            "deleted_at": null,
            "created_at": "2024-10-24T04:00:00.000000Z",
            "updated_at": "2026-05-29T02:47:00.000000Z",
            "jenis_tagihan": "Wisuda",
            "account_id": "WSD"
        }
    ]
}
JSON;

        $this->assertJson($dummyJson);

        $result = $this->service->generateFromJson($dummyJson, 2);

        // 1. Assert faker_fields
        $this->assertIsArray($result['faker_fields']);
        $this->assertCount(9, $result['faker_fields']);

        $fieldKeys = array_column($result['faker_fields'], 'key');
        $this->assertEqualsCanonicalizing([
            'status',
            'id',
            'kode',
            'keterangan',
            'deleted_at',
            'created_at',
            'updated_at',
            'jenis_tagihan',
            'account_id',
        ], $fieldKeys);

        $fieldsByKey = [];
        foreach ($result['faker_fields'] as $f) {
            $fieldsByKey[$f['key']] = $f;
        }

        $this->assertNull($fieldsByKey['status']['parent_key'] ?? null);
        $this->assertSame('data', $fieldsByKey['id']['parent_key'] ?? null);
        $this->assertSame('data', $fieldsByKey['kode']['parent_key'] ?? null);
        $this->assertSame('data', $fieldsByKey['account_id']['parent_key'] ?? null);

        // 2. Assert php_code
        $this->assertIsString($result['php_code']);
        $this->assertStringContainsString("'status'", $result['php_code']);
        $this->assertStringContainsString("'data'", $result['php_code']);
        $this->assertStringContainsString('collect(range(1, 2))->map(fn () => [', $result['php_code']);
        $this->assertStringContainsString("'id'", $result['php_code']);
        $this->assertStringContainsString("'kode'", $result['php_code']);
        $this->assertStringContainsString("'keterangan'", $result['php_code']);
        $this->assertStringContainsString("'deleted_at'", $result['php_code']);
        $this->assertStringContainsString("'created_at'", $result['php_code']);
        $this->assertStringContainsString("'updated_at'", $result['php_code']);
        $this->assertStringContainsString("'jenis_tagihan'", $result['php_code']);
        $this->assertStringContainsString("'account_id'", $result['php_code']);

        // 3. Assert sample_output
        $this->assertIsArray($result['sample_output']);
        $this->assertArrayHasKey('status', $result['sample_output']);
        $this->assertArrayHasKey('data', $result['sample_output']);
        $this->assertIsArray($result['sample_output']['data']);
        $this->assertCount(2, $result['sample_output']['data']);

        foreach ($result['sample_output']['data'] as $row) {
            $this->assertArrayHasKey('id', $row);
            $this->assertArrayHasKey('kode', $row);
            $this->assertArrayHasKey('keterangan', $row);
            $this->assertArrayHasKey('deleted_at', $row);
            $this->assertArrayHasKey('created_at', $row);
            $this->assertArrayHasKey('updated_at', $row);
            $this->assertArrayHasKey('jenis_tagihan', $row);
            $this->assertArrayHasKey('account_id', $row);
        }

        // 4. Assert JSON encode compatibility
        $fakerFieldsJson = json_encode($result['faker_fields']);
        $sampleOutputJson = json_encode($result['sample_output']);
        $this->assertJson($fakerFieldsJson);
        $this->assertJson($sampleOutputJson);
    }

    public function test_assert_string_schema(): void
    {
        $dummyJson = <<<'JSON'
{
    "status": "success",
    "data": [
        {
            "id": "0192bca3-e904-7249-bdf3-e1a6a0abe0d0",
            "kode": "REG",
            "keterangan": "reg",
            "deleted_at": null,
            "created_at": "2024-10-24T03:48:31.000000Z",
            "updated_at": "2026-05-29T02:47:00.000000Z",
            "jenis_tagihan": "Perkuliahan",
            "account_id": "REG"
        }
    ]
}
JSON;

        $expectedSchema = <<<'JSON'
{
  "type": "object",
  "properties": {
    "status": {
      "type": "string"
    },
    "data": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "format": "uuid"
          },
          "kode": {
            "type": "string"
          },
          "keterangan": {
            "type": "string"
          },
          "deleted_at": {
            "type": "null"
          },
          "created_at": {
            "type": "string",
            "format": "date-time"
          },
          "updated_at": {
            "type": "string",
            "format": "date-time"
          },
          "jenis_tagihan": {
            "type": "string"
          },
          "account_id": {
            "type": "string"
          }
        },
        "required": [
          "id",
          "kode",
          "keterangan",
          "deleted_at",
          "created_at",
          "updated_at",
          "jenis_tagihan",
          "account_id"
        ]
      },
      "description": "Array of 1 items"
    }
  },
  "required": [
    "status",
    "data"
  ]
}
JSON;

        $result = $this->service->generateFromJson($dummyJson);

        $this->assertJsonStringEqualsJsonString(
            $expectedSchema,
            json_encode($result['response_schema'])
        );
    }

    public function test_assert_string_schema_secenario_2(): void
    {

        $dummyJson = <<<'JSON'
{
    "status": "success",
    "data": [
        {
            "id": "550e8400-e29b-41d4-a716-446655440000",
            "kode": "001",
            "komponen": [
                {
                    "id": "550e8400-e29b-41d4-a716-446655440001",
                    "nama": "Biaya Pendaftaran",
                    "nominal": 500000,
                    "cicilan": [
                        {
                            "id": "550e8400-e29b-41d4-a716-446655440002",
                            "cicilan_ke": 1,
                            "nominal": 250000,
                            "jatuh_tempo": "2026-11-10",
                            "status": "lunas"
                        },
                        {
                            "id": "550e8400-e29b-41d4-a716-446655440003",
                            "cicilan_ke": 2,
                            "nominal": 250000,
                            "jatuh_tempo": "2026-12-10",
                            "status": "belum_lunas"
                        }
                    ]
                },
                {
                    "id": "550e8400-e29b-41d4-a716-446655440004",
                    "nama": "Biaya Semester",
                    "nominal": 3000000,
                    "cicilan": [
                        {
                            "id": "550e8400-e29b-41d4-a716-446655440005",
                            "cicilan_ke": 1,
                            "nominal": 1500000,
                            "jatuh_tempo": "2026-09-10",
                            "status": "terlambat"
                        },
                        {
                            "id": "550e8400-e29b-41d4-a716-446655440006",
                            "cicilan_ke": 2,
                            "nominal": 1500000,
                            "jatuh_tempo": "2026-12-10",
                            "status": "belum_lunas"
                        }
                    ]
                }
            ]
        },
        {
            "id": "550e8400-e29b-41d4-a716-446655440010",
            "kode": "002",
            "komponen": [
                {
                    "id": "550e8400-e29b-41d4-a716-446655440011",
                    "nama": "Biaya Praktikum",
                    "nominal": 750000,
                    "cicilan": [
                        {
                            "id": "550e8400-e29b-41d4-a716-446655440012",
                            "cicilan_ke": 1,
                            "nominal": 750000,
                            "jatuh_tempo": "2026-11-15",
                            "status": "belum_lunas"
                        }
                    ]
                }
            ]
        }
    ]
}
JSON;

        $result = $this->service->generateFromJson($dummyJson);

        // 1. Verify response_schema structure
        $schema = $result['response_schema'];
        $this->assertSame('object', $schema['type']);
        $this->assertArrayHasKey('status', $schema['properties']);
        $this->assertArrayHasKey('data', $schema['properties']);

        $dataSchema = $schema['properties']['data'];
        $this->assertSame('array', $dataSchema['type']);
        $itemProps = $dataSchema['items']['properties'];
        $this->assertSame('uuid', $itemProps['id']['format'] ?? null);
        $this->assertSame('string', $itemProps['kode']['type'] ?? null);
        $this->assertSame('array', $itemProps['komponen']['type'] ?? null);

        $komponenProps = $itemProps['komponen']['items']['properties'];
        $this->assertSame('uuid', $komponenProps['id']['format'] ?? null);
        $this->assertSame('string', $komponenProps['nama']['type'] ?? null);
        $this->assertSame('integer', $komponenProps['nominal']['type'] ?? null);
        $this->assertSame('array', $komponenProps['cicilan']['type'] ?? null);

        $cicilanProps = $komponenProps['cicilan']['items']['properties'];
        $this->assertSame('uuid', $cicilanProps['id']['format'] ?? null);
        $this->assertSame('integer', $cicilanProps['cicilan_ke']['type'] ?? null);
        $this->assertSame('integer', $cicilanProps['nominal']['type'] ?? null);
        $this->assertSame('date', $cicilanProps['jatuh_tempo']['format'] ?? null);
        $this->assertSame('string', $cicilanProps['status']['type'] ?? null);

        // 2. Verify faker_fields extraction
        $this->assertIsArray($result['faker_fields']);
        $keys = array_column($result['faker_fields'], 'key');
        $this->assertContains('status', $keys);
        $this->assertContains('kode', $keys);
        $this->assertContains('nama', $keys);
        $this->assertContains('cicilan_ke', $keys);
        $this->assertContains('jatuh_tempo', $keys);

        // 3. Verify php_code multi-level nested loop generation
        $this->assertIsString($result['php_code']);
        $this->assertStringContainsString('collect(range(1, 10))->map(fn () => [', $result['php_code']);
        $this->assertStringContainsString('// loop level 1', $result['php_code']);
        $this->assertStringContainsString("'komponen' => collect(range(1, fake()->numberBetween(2, 4)))->map(fn (\$i) => [", $result['php_code']);
        $this->assertStringContainsString('// loop level 2', $result['php_code']);
        $this->assertStringContainsString("'cicilan' => collect(range(1, fake()->numberBetween(1, 3)))->map(fn (\$ke) => [", $result['php_code']);

        // 4. Verify sample_output has 3 nested levels
        $this->assertIsArray($result['sample_output']);
        $this->assertContains($result['sample_output']['status'], ['success', 'error']);
        $this->assertIsArray($result['sample_output']['data']);
        $this->assertNotEmpty($result['sample_output']['data']);
        $firstItem = $result['sample_output']['data'][0];
        $this->assertArrayHasKey('komponen', $firstItem);
        $this->assertIsArray($firstItem['komponen']);
        $this->assertNotEmpty($firstItem['komponen']);
        $firstKomponen = $firstItem['komponen'][0];
        $this->assertArrayHasKey('cicilan', $firstKomponen);
        $this->assertIsArray($firstKomponen['cicilan']);
        $this->assertNotEmpty($firstKomponen['cicilan']);
        $firstCicilan = $firstKomponen['cicilan'][0];
        $this->assertArrayHasKey('cicilan_ke', $firstCicilan);
        $this->assertArrayHasKey('jatuh_tempo', $firstCicilan);
        $this->assertArrayHasKey('status', $firstCicilan);
    }

    public function test_assert_string_schema_secenario_3(): void
    {
        $dummyJsonSecenario3 = <<<'JSON'

{
  "data": [
    {
      "id": "01a0dbdf-03e9-72e7-aeba-bdbc36b2a7a6",
      "student": {
        "user_id": "019f925b-a5b1-72e1-b7fc-0243122e755f",
        "nim": "23103041021",
        "name": "FARHAN AL FIKRI",
        "fakultas": "TEKNIK",
        "prodi": "Teknik Informatika",
        "jenjang": "S1"
      },
      "name": "Foundations: Data, Data, Everywhere",
      "name_en": "Foundations: Data, Data, Everywhere",
      "penerbit": "Coursera",
      "published_at": "2026-09-25",
      "started_at": null,
      "ended_at": null,
      "certificate_type": "Kompetensi",
      "skpi_level": "Internasional",
      "file_name": "Coursera U0EIRYSYR6ZE.pdf",
      "file_url": "https://simawa.unwahas.ac.id/storage/sertifikat-mahasiswa/DIukSzD45SGrp4WaDYjh6t9vn58Mi5LYBTjkqV7j.pdf",
      "status": "disetujui",
      "created_at": "2026-09-26 11:00:20",
      "updated_at": "2026-09-26 11:05:46"
    } 
],
  "meta": {
    "current_page": 1,
    "from": 1,
    "last_page": 82,
    "per_page": 25,
    "to": 25,
    "total": 2047
  },
  "links": {
    "first": "https://simawa.unwahas.ac.id/api/v1/sertifikat/skpi?page=1",
    "last": "https://simawa.unwahas.ac.id/api/v1/sertifikat/skpi?page=82",
    "prev": null,
    "next": "https://simawa.unwahas.ac.id/api/v1/sertifikat/skpi?page=2"
  }
}

JSON;

        $dummyFakerExpectResult = <<<'JSON'
{
  "type": "object",
  "properties": {
    "data": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "format": "uuid"
          },
          "student": {
            "type": "object",
            "properties": {
              "user_id": {
                "type": "string",
                "format": "uuid"
              },
              "nim": {
                "type": "string"
              },
              "name": {
                "type": "string"
              },
              "fakultas": {
                "type": "string"
              },
              "prodi": {
                "type": "string"
              },
              "jenjang": {
                "type": "string"
              }
            },
            "required": [
              "user_id",
              "nim",
              "name",
              "fakultas",
              "prodi",
              "jenjang"
            ]
          },
          "name": {
            "type": "string"
          },
          "name_en": {
            "type": "string"
          },
          "penerbit": {
            "type": "string"
          },
          "published_at": {
            "type": "string",
            "format": "date"
          },
          "started_at": {
            "type": "null"
          },
          "ended_at": {
            "type": "null"
          },
          "certificate_type": {
            "type": "string"
          },
          "skpi_level": {
            "type": "string"
          },
          "file_name": {
            "type": "string"
          },
          "file_url": {
            "type": "string",
            "format": "uri"
          },
          "status": {
            "type": "string"
          },
          "created_at": {
            "type": "string",
            "format": "date-time"
          },
          "updated_at": {
            "type": "string",
            "format": "date-time"
          }
        },
        "required": [
          "id",
          "student",
          "name",
          "name_en",
          "penerbit",
          "published_at",
          "started_at",
          "ended_at",
          "certificate_type",
          "skpi_level",
          "file_name",
          "file_url",
          "status",
          "created_at",
          "updated_at"
        ]
      },
      "description": "Array of 1 items"
    },
    "meta": {
      "type": "object",
      "properties": {
        "current_page": {
          "type": "integer"
        },
        "from": {
          "type": "integer"
        },
        "last_page": {
          "type": "integer"
        },
        "per_page": {
          "type": "integer"
        },
        "to": {
          "type": "integer"
        },
        "total": {
          "type": "integer"
        }
      },
      "required": [
        "current_page",
        "from",
        "last_page",
        "per_page",
        "to",
        "total"
      ]
    },
    "links": {
      "type": "object",
      "properties": {
        "first": {
          "type": "string",
          "format": "uri"
        },
        "last": {
          "type": "string",
          "format": "uri"
        },
        "prev": {
          "type": "null"
        },
        "next": {
          "type": "string",
          "format": "uri"
        }
      },
      "required": [
        "first",
        "last",
        "prev",
        "next"
      ]
    }
  },
  "required": [
    "data",
    "meta",
    "links"
  ]
}

        
JSON;
        $this->assertJson($dummyJsonSecenario3);

        $result = $this->service->generateFromJson($dummyJsonSecenario3, 2);

        // 1. Verify response_schema structure
        $this->assertIsArray($result['response_schema']);
        $this->assertSame('object', $result['response_schema']['type']);
        $this->assertArrayHasKey('data', $result['response_schema']['properties']);
        $this->assertArrayHasKey('meta', $result['response_schema']['properties']);
        $this->assertArrayHasKey('links', $result['response_schema']['properties']);

        $dataSchema = $result['response_schema']['properties']['data'];
        $this->assertSame('array', $dataSchema['type']);
        $itemProps = $dataSchema['items']['properties'];
        $this->assertSame('uuid', $itemProps['id']['format'] ?? null);
        $this->assertSame('object', $itemProps['student']['type'] ?? null);
        $this->assertSame('uuid', $itemProps['student']['properties']['user_id']['format'] ?? null);
        $this->assertSame('uri', $itemProps['file_url']['format'] ?? null);
        $this->assertSame('null', $itemProps['started_at']['type'] ?? null);
        $this->assertSame('date-time', $itemProps['created_at']['format'] ?? null);
        $this->assertSame('date-time', $itemProps['updated_at']['format'] ?? null);

        $metaProps = $result['response_schema']['properties']['meta']['properties'];
        $this->assertSame('integer', $metaProps['current_page']['type'] ?? null);
        $this->assertSame('integer', $metaProps['total']['type'] ?? null);

        $linksProps = $result['response_schema']['properties']['links']['properties'];
        $this->assertSame('uri', $linksProps['first']['format'] ?? null);
        $this->assertSame('null', $linksProps['prev']['type'] ?? null);

        // 2. Verify faker_fields extraction
        $this->assertIsArray($result['faker_fields']);
        $keys = array_column($result['faker_fields'], 'key');
        $this->assertContains('id', $keys);
        $this->assertContains('user_id', $keys);
        $this->assertContains('nim', $keys);
        $this->assertContains('name', $keys);
        $this->assertContains('file_url', $keys);
        $this->assertContains('current_page', $keys);
        $this->assertContains('first', $keys);

        // 3. Verify php_code generation
        $this->assertIsString($result['php_code']);
        $this->assertStringContainsString('collect(range(1, 2))->map(fn () => [', $result['php_code']);
        $this->assertMatchesRegularExpression("/'student'\s*=>\s*\[/", $result['php_code']);
        $this->assertStringContainsString("'user_id'", $result['php_code']);
        $this->assertMatchesRegularExpression("/'meta'\s*=>\s*\[/", $result['php_code']);
        $this->assertMatchesRegularExpression("/'links'\s*=>\s*\[/", $result['php_code']);

        // 4. Verify sample_output
        $this->assertIsArray($result['sample_output']);
        $this->assertArrayHasKey('data', $result['sample_output']);
        $this->assertArrayHasKey('meta', $result['sample_output']);
        $this->assertArrayHasKey('links', $result['sample_output']);
        $this->assertCount(2, $result['sample_output']['data']);

        $firstItem = $result['sample_output']['data'][0];
        $this->assertArrayHasKey('student', $firstItem);
        $this->assertIsArray($firstItem['student']);
        $this->assertArrayHasKey('user_id', $firstItem['student']);
        $this->assertArrayHasKey('nim', $firstItem['student']);
        $this->assertArrayHasKey('file_url', $firstItem);

        $this->assertArrayHasKey('first', $result['sample_output']['links']);
        $this->assertArrayHasKey('current_page', $result['sample_output']['meta']);

        // 5. Assert JSON encode compatibility
        $fakerFieldsJson = json_encode($result['faker_fields']);
        $sampleOutputJson = json_encode($result['sample_output']);
        $this->assertJson($fakerFieldsJson);
        $this->assertJson($sampleOutputJson);
        $this->assertJsonStringEqualsJsonString(
            $dummyFakerExpectResult,
            json_encode($result['response_schema'])
        );
    }
}
