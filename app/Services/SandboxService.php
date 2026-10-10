<?php

namespace App\Services;

use App\Models\ItemShort;
use Illuminate\Database\Eloquent\Collection;

class SandboxService
{
    /**
     * Get item shorts with master URLs and schema payloads for the sandbox API tester.
     *
     * @return Collection<int, ItemShort>
     */
    public function getItemShortsForSandbox(): Collection
    {
        $items = ItemShort::with([
            'masterUrl:id,original_name,original_url',
            'schemaPayloads.fakerDefinition',
        ])
            ->latest()
            ->get();

        $items->makeVisible(['short_token']);

        return $items;
    }
}
