<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/** Append-only — no update()/delete() is ever called on this model. */
#[Fillable(['user_id', 'user_type', 'action', 'entity', 'entity_id', 'before', 'after', 'ip'])]
class ActivityLog extends Model
{
    const UPDATED_AT = null;

    protected $table = 'activity_log';

    protected function casts(): array
    {
        return ['before' => 'array', 'after' => 'array'];
    }

    /** Any of the 3 portal users — every portal's writes get logged. */
    public function user(): MorphTo
    {
        return $this->morphTo(name: 'user', type: 'user_type', id: 'user_id');
    }
}
