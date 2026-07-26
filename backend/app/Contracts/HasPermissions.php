<?php

namespace App\Contracts;

/**
 * Implemented by all 3 portal user models (Admin\User, Partner\User,
 * Student\User) so Gate::define() and anything else that just needs "can
 * this authenticated principal do X" can type-hint one contract instead of
 * a concrete class that only ever matched one of the three tables.
 */
interface HasPermissions
{
    /** Flat {permissionKey: bool} map, e.g. {"leads": true, "finance": false}. */
    public function permissions(): array;
}
