<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['title', 'image_url', 'link_url', 'starts_at', 'ends_at', 'is_active', 'branch_id'])]
class Banner extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    public function isCurrentlyActive(): bool
    {
        if (! $this->is_active) {
            return false;
        }
        $now = now();

        return (! $this->starts_at || $this->starts_at->lte($now)) && (! $this->ends_at || $this->ends_at->gte($now));
    }
}