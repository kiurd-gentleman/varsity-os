<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['client_id', 'status', 'locked_at', 'confirmed_at'])]
class CourseRanking extends Model
{
    protected function casts(): array
    {
        return ['locked_at' => 'datetime', 'confirmed_at' => 'datetime'];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(CourseRankingItem::class)->orderBy('position');
    }
}
