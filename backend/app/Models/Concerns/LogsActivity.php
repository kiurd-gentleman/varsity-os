<?php

namespace App\Models\Concerns;

use App\Models\ActivityLog;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Request;

/**
 * Model-observer-driven, append-only audit trail — applied to the models
 * where "who did what, when" genuinely matters (money, approvals, access),
 * not blanket across every table.
 */
trait LogsActivity
{
    public static function bootLogsActivity(): void
    {
        static::created(fn ($model) => self::recordActivity('create', $model, null, $model->toArray()));

        static::updated(function ($model) {
            $changes = $model->getChanges();
            if (empty($changes)) {
                return;
            }
            $before = collect($model->getOriginal())->only(array_keys($changes))->all();
            self::recordActivity('update', $model, $before, $changes);
        });

        static::deleted(fn ($model) => self::recordActivity('delete', $model, $model->toArray(), null));
    }

    private static function recordActivity(string $action, $model, ?array $before, ?array $after): void
    {
        $user = Auth::user();

        ActivityLog::create([
            'user_id' => $user?->getKey(),
            'user_type' => $user?->getMorphClass(),
            'action' => $action,
            'entity' => class_basename($model),
            'entity_id' => $model->getKey(),
            'before' => $before,
            'after' => $after,
            'ip' => Request::ip(),
        ]);
    }
}
