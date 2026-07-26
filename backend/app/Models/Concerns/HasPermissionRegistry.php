<?php

namespace App\Models\Concerns;

use App\Support\PermissionRegistry;

/**
 * Shared by every portal user model. Each model still defines its own
 * permissionProfileKey() — admin/staff compose role+staff_level, partner
 * resolves via its own role column, student is a fixed constant — but the
 * lookup against PermissionRegistry is identical for all three.
 */
trait HasPermissionRegistry
{
    abstract public function permissionProfileKey(): string;

    public function permissions(): array
    {
        return app(PermissionRegistry::class)->forProfile($this->permissionProfileKey());
    }

    public function seesAllBranches(): bool
    {
        return (bool) ($this->permissions()['seeAllBranches'] ?? false);
    }
}
