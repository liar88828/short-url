<?php

namespace App\Services;

use App\Data\Validate\StoreMasterUrlData;
use App\Data\Validate\UpdateMasterUrlData;
use App\Models\MasterUrl;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

class MasterUrlService
{
    /**
     * Get list of master URLs for dropdown / selection.
     *
     * @return Collection<int, MasterUrl>
     */
    public function getMasterUrlsList(): Collection
    {
        return MasterUrl::select('id', 'original_name', 'original_url')
            ->orderBy('original_name')
            ->get();
    }

    /**
     * Get paginated master URLs with transformed token visibility.
     */
    public function getPaginatedMasterUrls(int $perPage = 10): LengthAwarePaginator
    {
        $masterUrls = MasterUrl::with([
            'itemShorts' => fn ($q) => $q->with('schemaPayloads')->latest(),
        ])
            ->latest()
            ->paginate($perPage);

        $masterUrls->getCollection()->transform(function (MasterUrl $master) {
            $master->makeVisible(['original_token']);
            $master->itemShorts->makeVisible(['short_token']);

            return $master;
        });

        return $masterUrls;
    }

    /**
     * Prepare a master URL for edit view by making secret tokens visible.
     */
    public function prepareForEdit(MasterUrl $masterUrl): MasterUrl
    {
        return $masterUrl->makeVisible(['original_token']);
    }

    /**
     * Create a new master URL.
     *
     * @param  StoreMasterUrlData|array<string, mixed>  $data
     */
    public function create(StoreMasterUrlData|array $data): MasterUrl
    {
        $attributes = $data instanceof StoreMasterUrlData ? $data->toArray() : $data;

        return MasterUrl::create($attributes);
    }

    /**
     * Update the specified master URL.
     *
     * @param  UpdateMasterUrlData|array<string, mixed>  $data
     */
    public function update(MasterUrl $masterUrl, UpdateMasterUrlData|array $data): MasterUrl
    {
        $attributes = $data instanceof UpdateMasterUrlData ? $data->toArray() : $data;

        $masterUrl->update($attributes);

        return $masterUrl;
    }

    /**
     * Delete the specified master URL.
     */
    public function delete(MasterUrl $masterUrl): bool
    {
        return (bool) $masterUrl->delete();
    }
}
