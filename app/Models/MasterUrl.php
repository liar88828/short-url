<?php

namespace App\Models;

use Database\Factories\MasterUrlFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $original_name
 * @property string $original_url
 * @property string $original_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Collection<int, ItemShort> $itemShorts
 */
#[Fillable(['original_name', 'original_url', 'original_token'])]
#[Hidden(['original_token'])]
class MasterUrl extends Model
{
    /** @use HasFactory<MasterUrlFactory> */
    use HasFactory;

    /**
     * Get the item short URLs for the master URL.
     *
     * @return HasMany<ItemShort, $this>
     */
    public function itemShorts(): HasMany
    {
        return $this->hasMany(ItemShort::class);
    }
}
