<?php

namespace App\Models\Concerns;

use App\Models\CommunicationThread;
use Illuminate\Database\Eloquent\Relations\MorphToMany;

/**
 * Shared by all 3 portal user models — chat spans staff, partner/aggregator,
 * and student, so thread membership is a polymorphic many-to-many keyed on
 * the `participant` morph (thread_participants.participant_type/_id).
 */
trait Participates
{
    public function chatThreads(): MorphToMany
    {
        return $this->morphToMany(CommunicationThread::class, 'participant', 'thread_participants')
            ->withPivot('last_read_at')
            ->withTimestamps();
    }
}
