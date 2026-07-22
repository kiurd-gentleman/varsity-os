<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['key', 'label', 'category'])]
class Permission extends Model
{
    /** @use HasFactory<\Database\Factories\PermissionFactory> */
    use HasFactory;

    public function profiles(): BelongsToMany
    {
        return $this->belongsToMany(PermissionProfile::class, 'permission_profile_permission')
            ->withPivot('allowed')
            ->withTimestamps();
    }
}
