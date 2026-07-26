<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Models\Branch;
use App\Models\Task;
use App\Models\Admin\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TaskController extends Controller
{
    public function index(Request $request): Response
    {
        $tasks = $this->filteredQuery($request)
            ->with('assignee:id,name')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('tasks/index', [
            'tasks' => $tasks,
            'filters' => $request->only('status', 'q'),
            'assignableUsers' => User::query()->whereIn('role', ['admin', 'staff'])->get(['id', 'name']),
            // Same branch-picker pattern as Leads/Appointments/Clients: staff
            // get branch_id auto-assigned from their account (BelongsToBranch),
            // admins don't have one and must pick it explicitly.
            'requiresBranch' => $request->user()->branch_id === null,
            'branches' => Branch::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        $tasks = $this->filteredQuery($request)->with('assignee:id,name')->get();

        return response()->json($tasks);
    }

    private function filteredQuery(Request $request)
    {
        return Task::query()
            ->when($request->string('status')->isNotEmpty(), fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                $q->where(fn ($q) => $q->where('title', 'like', $term)->orWhere('description', 'like', $term));
            })
            ->orderByRaw('due_at IS NULL, due_at asc');
    }

    public function store(StoreTaskRequest $request): RedirectResponse
    {
        Task::create([
            ...$request->validated(),
            'created_by' => $request->user()->id,
        ]);

        return to_route('tasks.index');
    }

    public function update(UpdateTaskRequest $request, Task $task): RedirectResponse
    {
        $data = $request->validated();

        if (isset($data['status']) && $data['status'] !== $task->status) {
            $task->history()->create([
                'from_status' => $task->status,
                'to_status' => $data['status'],
                'changed_by' => $request->user()->id,
            ]);
        }

        $task->update($data);

        return to_route('tasks.index');
    }

    public function destroy(Task $task): RedirectResponse
    {
        $task->delete();

        return to_route('tasks.index');
    }
}