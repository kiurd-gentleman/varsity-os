<?php

namespace App\Support;

use App\Models\Permission;
use App\Models\PermissionProfile;
use Illuminate\Support\Facades\Cache;

/**
 * Loads the permission_profile_permissions matrix into a flat, cached
 * {profileKey: {permissionKey: bool}} map — the server-side equivalent of the
 * old app's DEFAULT_PERMISSIONS[role] object, editable at runtime by Admin
 * via the /admin/roles screen instead of requiring a code deploy.
 */
class PermissionRegistry
{
    private const CACHE_KEY = 'permission_registry.v1';

    public function all(): array
    {
        return Cache::rememberForever(self::CACHE_KEY, function () {
            $matrix = [];

            foreach (PermissionProfile::with('permissions')->get() as $profile) {
                $matrix[$profile->key] = $profile->permissions
                    ->mapWithKeys(fn (Permission $permission) => [
                        $permission->key => (bool) $permission->pivot->allowed,
                    ])
                    ->all();
            }

            return $matrix;
        });
    }

    public function forProfile(string $profileKey): array
    {
        return $this->all()[$profileKey] ?? [];
    }

    public function allPermissionKeys(): array
    {
        return Cache::rememberForever(self::CACHE_KEY.'.keys', fn () => Permission::pluck('key')->all());
    }

    public function flush(): void
    {
        Cache::forget(self::CACHE_KEY);
        Cache::forget(self::CACHE_KEY.'.keys');
    }
}
