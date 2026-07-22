<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['subject'])]
class CommunicationThread extends Model
{
    use HasFactory;

    public function participants(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'thread_participants')->withPivot('last_read_at')->withTimestamps();
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class)->orderBy('created_at');
    }

    /** Deterministic thread lookup for a 1:1 conversation between two users. */
    public static function betweenUsers(User $a, User $b): self
    {
        // withCount()->having() on the aliased count column works on MySQL
        // but Postgres rejects HAVING on a SELECT-list alias, so the count
        // filter is applied in PHP instead.
        $thread = self::whereHas('participants', fn ($q) => $q->where('users.id', $a->id))
            ->whereHas('participants', fn ($q) => $q->where('users.id', $b->id))
            ->withCount('participants')
            ->get()
            ->firstWhere('participants_count', 2);

        if ($thread) {
            return $thread;
        }

        $thread = self::create([]);
        $thread->participants()->attach([$a->id, $b->id]);

        return $thread;
    }
}
