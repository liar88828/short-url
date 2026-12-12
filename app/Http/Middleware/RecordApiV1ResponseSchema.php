<?php

namespace App\Http\Middleware;

use App\Models\GlobalSetting;
use App\Models\ItemShort;
use App\Models\MasterUrl;
use App\Services\SchemaPayloadService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class RecordApiV1ResponseSchema
{
    public function __construct(
        public SchemaPayloadService $schemaPayloads,
    ) {}

    /**
     * Automatically save the inferred JSON response schema on successful 2xx API v1 responses.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $status = $response->getStatusCode();

        if ($status < 200 || $status >= 300 || ! GlobalSetting::current()->is_api_v1_schema_enabled) {
            return $response;
        }

        $content = $response->getContent();

        if (! is_string($content) || trim($content) === '') {
            return $response;
        }

        try {
            $decoded = json_decode($content, false, 512, JSON_THROW_ON_ERROR);
        } catch (Throwable) {
            return $response;
        }

        try {
            $itemShort = $this->resolveApiV1ItemShort();
            $path = ltrim($request->path(), '/');
            $subPath = Str::startsWith($path, 'api/v1')
                ? trim(substr($path, strlen('api/v1')), '/')
                : trim($path, '/');

            $method = strtoupper($request->method());
            $schema = $this->inferJsonSchema($decoded);

            $this->schemaPayloads->storeOrUpdate([
                'item_short_id' => $itemShort->id,
                'sub_path' => $subPath,
                'http_method' => $method,
                'response_schema' => is_array($schema) ? $schema : null,
                'is_validated' => true,
                'label' => $subPath !== '' ? "API v1 {$method} /{$subPath}" : "API v1 {$method} /",
            ]);
        } catch (Throwable) {
            // Never fail a successful API response if schema recording encounters an issue.
        }

        return $response;
    }

    protected function resolveApiV1ItemShort(): ItemShort
    {
        $masterUrl = MasterUrl::query()->firstOrCreate(
            ['original_name' => 'SSO Provider API v1'],
            [
                'original_url' => rtrim((string) config('app.url'), '/').'/api/v1',
                'original_token' => '',
            ],
        );

        return ItemShort::query()->firstOrCreate(
            ['short_url' => 'api-v1'],
            [
                'master_url_id' => $masterUrl->id,
                'short_name' => 'SSO Provider API v1',
                'short_token' => '',
            ],
        );
    }

    /**
     * Infer a JSON Schema structure from a decoded JSON value.
     *
     * @return array<string, mixed>
     */
    protected function inferJsonSchema(mixed $value): array
    {
        if ($value === null) {
            return ['type' => 'null'];
        }

        if (is_bool($value)) {
            return ['type' => 'boolean'];
        }

        if (is_int($value)) {
            return ['type' => 'integer'];
        }

        if (is_float($value)) {
            return ['type' => 'number'];
        }

        if (is_string($value)) {
            return ['type' => 'string'];
        }

        if (is_array($value)) {
            if ($value === []) {
                return ['type' => 'array', 'items' => (object) []];
            }

            return [
                'type' => 'array',
                'items' => $this->inferJsonSchema($value[0]),
            ];
        }

        if (is_object($value)) {
            $properties = [];
            $required = [];

            foreach (get_object_vars($value) as $key => $propValue) {
                $properties[(string) $key] = $this->inferJsonSchema($propValue);
                $required[] = (string) $key;
            }

            return [
                'type' => 'object',
                'properties' => $properties,
                'required' => $required,
            ];
        }

        return [];
    }
}
