<?php

namespace App\Support;

use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Database\Eloquent\Relations\Relation;

/**
 * Resolves a {type, id} pair (the morph-map aliases from
 * AppServiceProvider — 'admin'/'partner'/'student') back to the actual
 * portal user model. Used wherever chat/agreements/etc. need to look up a
 * specific participant across all 3 tables from a tagged reference.
 */
class PortalUsers
{
    public static function find(string $type, int $id): ?Authenticatable
    {
        $class = Relation::getMorphedModel($type);

        return $class ? $class::find($id) : null;
    }
}
