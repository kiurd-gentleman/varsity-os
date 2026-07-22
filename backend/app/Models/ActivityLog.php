<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Append-only — no update()/delete() is ever called on this model. */
#[Fillable(['user_id', 'action', 'entity', 'entity_id', 'before', 'after', 'ip'])]
class ActivityLog extends Model
{
    const UPDATED_AT = null;

    protected $table = 'activity_log';

    protected function casts(): array
    {
        return ['before' => 'array', 'after' => 'array'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
