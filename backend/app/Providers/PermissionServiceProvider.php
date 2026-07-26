<?php

namespace App\Providers;

use App\Contracts\HasPermissions;
use App\Support\PermissionRegistry;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;

class PermissionServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(PermissionRegistry::class);
    }

    /**
     * Register one Gate per permission key so `$user->can('leads')`,
     * `Route::middleware('can:leads')`, and `@can('leads')` all work against
     * the same permission_profile_permissions matrix an Admin can edit at
     * runtime — the server-side equivalent of the old app's can(key) helper.
     */
    public function boot(): void
    {
        // Table may not exist yet on a fresh checkout before migrations run.
        if (! Schema::hasTable('permissions')) {
            return;
        }

        $registry = $this->app->make(PermissionRegistry::class);

        foreach ($registry->allPermissionKeys() as $key) {
            Gate::define($key, fn (HasPermissions $user) => (bool) ($user->permissions()[$key] ?? false));
        }
    }
}
