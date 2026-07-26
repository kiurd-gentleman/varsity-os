<?php

namespace App\Models;

use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['subject'])]
class CommunicationThread extends Model
{
    use HasFactory;

    /**
     * The pivot rows as first-class models (see ThreadParticipant) — chat
     * membership spans all 3 portal user types, so this is a polymorphic
     * one-to-many rather than a plain belongsToMany.
     */
    public function participantRows(): HasMany
    {
        return $this->hasMany(ThreadParticipant::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class)->orderBy('created_at');
    }

    /**
     * The actual participant models (mixed Admin/Partner/Student instances).
     * Eager-load `participantRows.participant` first to avoid N+1 on lists.
     */
    protected function participants(): Attribute
    {
        return Attribute::get(fn () => $this->participantRows->map->participant);
    }

    /** Deterministic thread lookup for a 1:1 conversation between two portal users. */
    public static function betweenUsers(Authenticatable $a, Authenticatable $b): self
    {
        // withCount()->having() on the aliased count column works on MySQL
        // but Postgres rejects HAVING on a SELECT-list alias, so the count
        // filter is applied in PHP instead.
        $thread = self::whereHas('participantRows', fn ($q) => $q->where('participant_type', $a->getMorphClass())->where('participant_id', $a->getAuthIdentifier()))
            ->whereHas('participantRows', fn ($q) => $q->where('participant_type', $b->getMorphClass())->where('participant_id', $b->getAuthIdentifier()))
            ->withCount('participantRows')
            ->get()
            ->firstWhere('participant_rows_count', 2);

        if ($thread) {
            return $thread;
        }

        $thread = self::create([]);
        $a->chatThreads()->attach($thread->id);
        $b->chatThreads()->attach($thread->id);

        return $thread;
    }
}
