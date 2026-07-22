<?php

namespace App\Http\Controllers;

use App\Events\MessageSent;
use App\Models\CommunicationThread;
use App\Models\Message;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ChatController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $threads = $user->chatThreads()->with(['participants:id,name'])->latest('updated_at')->get();

        // Who this user is allowed to start a new conversation with mirrors
        // the old app's per-role contact list (staff <-> students/partners,
        // students <-> their counselor).
        $contacts = match ($user->role) {
            'student' => User::where('role', 'staff')->get(['id', 'name']),
            'partner', 'aggregator' => User::where('role', 'staff')->get(['id', 'name']),
            default => User::where('id', '!=', $user->id)->get(['id', 'name', 'role']),
        };

        return Inertia::render('chat/index', [
            'threads' => $threads->map(fn (CommunicationThread $t) => [
                'id' => $t->id,
                'participants' => $t->participants,
            ]),
            'contacts' => $contacts,
        ]);
    }

    public function show(Request $request, CommunicationThread $thread): Response
    {
        abort_unless($thread->participants->contains($request->user()->id), 403);

        $thread->participants()->updateExistingPivot($request->user()->id, ['last_read_at' => now()]);

        return Inertia::render('chat/show', [
            'thread' => ['id' => $thread->id, 'participants' => $thread->participants],
            'messages' => $thread->messages()->with('sender:id,name')->get(),
        ]);
    }

    public function startWith(Request $request, User $user): RedirectResponse
    {
        $thread = CommunicationThread::betweenUsers($request->user(), $user);

        return to_route('chat.show', $thread);
    }

    public function store(Request $request, CommunicationThread $thread): RedirectResponse
    {
        abort_unless($thread->participants->contains($request->user()->id), 403);

        $data = $request->validate(['body' => ['required', 'string', 'max:2000']]);

        $message = Message::create([
            'communication_thread_id' => $thread->id,
            'sender_id' => $request->user()->id,
            'body' => $data['body'],
        ]);

        $thread->touch();
        broadcast(new MessageSent($message->load('sender:id,name')))->toOthers();

        return back();
    }
}
