<?php

namespace App\Http\Controllers\Admin;

use App\Events\MessageSent;
use App\Http\Controllers\Controller;
use App\Models\Admin\User;
use App\Models\CommunicationThread;
use App\Models\Message;
use App\Models\Partner\User as PartnerUser;
use App\Models\Student\User as StudentUser;
use App\Support\PortalUsers;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Staff/admin's own chat — sees everyone (staff, partners/aggregators,
 * students) as potential contacts. Partner and Student portals get their
 * own narrower ChatController instead of shared role-branching here.
 */
class ChatController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $threads = $user->chatThreads()->with('participantRows.participant')->latest('updated_at')->get();

        return Inertia::render('admin/chat/index', [
            'threads' => $threads->map(fn (CommunicationThread $t) => [
                'id' => $t->id,
                'participants' => $this->serialize($t->participants),
            ]),
            'contacts' => $this->contacts($user),
        ]);
    }

    public function show(Request $request, CommunicationThread $thread): Response
    {
        $user = $request->user();
        abort_unless($this->isParticipant($thread, $user), 403);

        $thread->participantRows()
            ->where('participant_type', $user->getMorphClass())
            ->where('participant_id', $user->id)
            ->update(['last_read_at' => now()]);

        return Inertia::render('admin/chat/show', [
            'thread' => ['id' => $thread->id, 'participants' => $this->serialize($thread->participants)],
            'messages' => $thread->messages()->with('sender')->get()->map(fn (Message $m) => [
                'id' => $m->id,
                'body' => $m->body,
                'created_at' => $m->created_at,
                'sender' => $m->sender ? ['id' => $m->sender->id, 'name' => $m->sender->name, 'type' => $m->sender_type] : null,
            ]),
        ]);
    }

    public function startWith(Request $request, string $type, int $id): RedirectResponse
    {
        $other = PortalUsers::find($type, $id);
        abort_if(! $other, 404);

        $thread = CommunicationThread::betweenUsers($request->user(), $other);

        return to_route('chat.show', $thread);
    }

    public function store(Request $request, CommunicationThread $thread): RedirectResponse
    {
        $user = $request->user();
        abort_unless($this->isParticipant($thread, $user), 403);

        $data = $request->validate(['body' => ['required', 'string', 'max:2000']]);

        $message = Message::create([
            'communication_thread_id' => $thread->id,
            'sender_id' => $user->id,
            'sender_type' => $user->getMorphClass(),
            'body' => $data['body'],
        ]);

        $thread->touch();
        broadcast(new MessageSent($message->load('sender')))->toOthers();

        return back();
    }

    private function isParticipant(CommunicationThread $thread, Authenticatable $user): bool
    {
        return $thread->participantRows->contains(
            fn ($row) => $row->participant_type === $user->getMorphClass() && $row->participant_id === $user->getAuthIdentifier()
        );
    }

    private function serialize(Collection $participants): Collection
    {
        return $participants->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'type' => $p->getMorphClass()]);
    }

    /** Every other portal user is a valid contact from the admin portal. */
    private function contacts(User $user): Collection
    {
        $staff = User::where('id', '!=', $user->id)->get(['id', 'name'])
            ->map(fn ($u) => ['id' => $u->id, 'name' => $u->name, 'type' => 'admin']);

        $partners = PartnerUser::query()->get(['id', 'name'])
            ->map(fn ($u) => ['id' => $u->id, 'name' => $u->name, 'type' => 'partner']);

        $students = StudentUser::query()->get(['id', 'name'])
            ->map(fn ($u) => ['id' => $u->id, 'name' => $u->name, 'type' => 'student']);

        return $staff->concat($partners)->concat($students)->values();
    }
}
