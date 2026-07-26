<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/**
 * The thread_participants pivot as a first-class model rather than a plain
 * array pivot — needed because chat membership spans all 3 portal user
 * types, and a polymorphic "this row belongs to one of several types" is
 * exactly what morphTo is for (unlike a single morphToMany call, which can
 * only ever return one concrete type at a time).
 */
class ThreadParticipant extends Model
{
    protected $fillable = ['communication_thread_id', 'participant_type', 'participant_id', 'last_read_at'];

    protected function casts(): array
    {
        return ['last_read_at' => 'datetime'];
    }

    public function thread(): BelongsTo
    {
        return $this->belongsTo(CommunicationThread::class, 'communication_thread_id');
    }

    public function participant(): MorphTo
    {
        return $this->morphTo();
    }
}
