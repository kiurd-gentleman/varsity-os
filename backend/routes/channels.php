<?php

use App\Models\Admin\User as AdminUser;
use App\Models\CommunicationThread;
use App\Models\Partner\User as PartnerUser;
use App\Models\Student\User as StudentUser;
use Illuminate\Support\Facades\Broadcast;

// One private-notification channel per portal model — Laravel's default
// naming derives the channel from the notifiable's FQCN (dots for
// backslashes), so each of the 3 classes needs its own registration.
foreach ([AdminUser::class, PartnerUser::class, StudentUser::class] as $modelClass) {
    Broadcast::channel(str_replace('\\', '.', $modelClass).'.{id}', function ($user, $id) use ($modelClass) {
        return $user instanceof $modelClass && (int) $user->id === (int) $id;
    });
}

Broadcast::channel('thread.{threadId}', function ($user, $threadId) {
    $thread = CommunicationThread::find($threadId);

    return $thread?->participantRows->contains(
        fn ($row) => $row->participant_type === $user->getMorphClass() && $row->participant_id === $user->id
    ) ?? false;
});
