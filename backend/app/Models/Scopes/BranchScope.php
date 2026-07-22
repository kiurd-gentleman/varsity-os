<?php

namespace App\Models\Scopes;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;
use Illuminate\Support\Facades\Auth;

/**
 * The MySQL/Postgres-portable equivalent of the Blueprint's Postgres-RLS
 * branch isolation: unless the authenticated user has the `seeAllBranches`
 * permission, every query against a branch-owned model is automatically
 * constrained to their own branch_id.
 */
class BranchScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        $user = Auth::user();

        if (! $user) {
            return;
        }

        if ($user->seesAllBranches()) {
            return;
        }

        $builder->where($model->getTable().'.branch_id', $user->branch_id);
    }
}
