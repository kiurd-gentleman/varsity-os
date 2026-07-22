<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['name', 'base_url', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'branch_id'])]
class UtmLink extends Model
{
    use HasFactory;

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function fullUrl(): string
    {
        $query = http_build_query(array_filter([
            'utm_source' => $this->utm_source,
            'utm_medium' => $this->utm_medium,
            'utm_campaign' => $this->utm_campaign,
            'utm_content' => $this->utm_content,
        ]));

        $separator = str_contains($this->base_url, '?') ? '&' : '?';

        return "{$this->base_url}{$separator}{$query}";
    }
}