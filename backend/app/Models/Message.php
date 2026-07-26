<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

#[Fillable(['communication_thread_id', 'sender_id', 'sender_type', 'body'])]
class Message extends Model
{
    use HasFactory;

    public function thread(): BelongsTo
    {
        return $this->belongsTo(CommunicationThread::class, 'communication_thread_id');
    }

    /** Any of the 3 portal users — chat spans staff, partner/aggregator, and student. */
    public function sender(): MorphTo
    {
        return $this->morphTo(name: 'sender', type: 'sender_type', id: 'sender_id');
    }
}
