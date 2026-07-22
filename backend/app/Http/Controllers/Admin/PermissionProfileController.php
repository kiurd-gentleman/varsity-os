<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\PermissionProfile;
use App\Support\PermissionRegistry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PermissionProfileController extends Controller
{
    public function index(): Response
    {
        $permissions = Permission::orderBy('category')->orderBy('key')->get();
        $profiles = PermissionProfile::with('permissions')->get();

        $matrix = $profiles->map(fn (PermissionProfile $profile) => [
            'key' => $profile->key,
            'label' => $profile->label,
            'grants' => $profile->permissions->mapWithKeys(fn ($p) => [$p->key => (bool) $p->pivot->allowed]),
        ]);

        return Inertia::render('admin/permissions/index', [
            'permissions' => $permissions,
            'profiles' => $matrix,
        ]);
    }

    /**
     * Bulk-update one cell of the matrix — invalidates the cached
     * permission map so the change takes effect immediately, matching the
     * old app's "settings.permissions[role] override, no redeploy" model.
     */
    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'profile_key' => ['required', 'string', 'exists:permission_profiles,key'],
            'permission_key' => ['required', 'string', 'exists:permissions,key'],
            'allowed' => ['required', 'boolean'],
        ]);

        $profile = PermissionProfile::where('key', $data['profile_key'])->firstOrFail();
        $permission = Permission::where('key', $data['permission_key'])->firstOrFail();

        $profile->permissions()->syncWithoutDetaching([$permission->id => ['allowed' => $data['allowed']]]);

        app(PermissionRegistry::class)->flush();

        return back();
    }
}
