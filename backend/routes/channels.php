<?php

use App\Models\CommunicationThread;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('thread.{threadId}', function ($user, $threadId) {
    return CommunicationThread::find($threadId)?->participants->contains($user->id) ?? false;
});
