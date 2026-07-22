<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['key', 'label'])]
class PermissionProfile extends Model
{
    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'permission_profile_permission')
            ->withPivot('allowed')
            ->withTimestamps();
    }

    /**
     * Resolve the profile key for a given role + staff level combination.
     * Mirrors the old app's `role` -> DEFAULT_PERMISSIONS[role] lookup, extended
     * with staff_level so Staff (intern/associate/manager) resolve to distinct profiles.
     */
    public static function keyFor(string $role, ?string $staffLevel = null): string
    {
        return $role === 'staff' && $staffLevel
            ? "staff:{$staffLevel}"
            : $role;
    }
}
