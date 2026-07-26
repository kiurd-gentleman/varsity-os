<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreClientRequest;
use App\Http\Requests\UpdateClientRequest;
use App\Models\Branch;
use App\Models\Client;
use App\Models\Course;
use App\Models\Admin\User;
use App\Services\CourseRankingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    public function index(Request $request): Response
    {
        $clients = $this->filteredQuery($request)
            ->with(['assignee:id,name', 'branch:id,name'])
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('clients/index', [
            'clients' => $clients,
            'filters' => $request->only('q', 'status'),
            'statuses' => Client::STATUSES,
            'assignableUsers' => User::whereIn('role', ['admin', 'staff'])->get(['id', 'name']),
            'requiresBranch' => $request->user()->branch_id === null,
            'branches' => Branch::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        $clients = $this->filteredQuery($request)->with(['assignee:id,name', 'branch:id,name'])->get();

        return response()->json($clients);
    }

    private function filteredQuery(Request $request)
    {
        return Client::query()
            ->visibleTo($request->user())
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                $q->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('phone', 'like', $term)->orWhere('email', 'like', $term));
            })
            ->when($request->string('status')->isNotEmpty(), fn ($q) => $q->where('status', $request->string('status')))
            ->latest();
    }

    public function show(Client $client, CourseRankingService $rankings): Response
    {
        $client->load([
            'assignee:id,name',
            'branch:id,name',
            'applications.university:id,name,country',
            'applications.course:id,name',
            'applications.visaApplication',
            'documents.verifiedBy:id,name',
        ]);

        $ranking = $rankings->getOrCreate($client);
        $ranking->load('items.course.university:id,name,country');

        return Inertia::render('clients/show', [
            'client' => $client,
            'courseRanking' => $ranking,
            'availableCourses' => Course::with('university:id,name')->where('is_active', true)->get(['id', 'name', 'university_id']),
        ]);
    }

    public function store(StoreClientRequest $request): RedirectResponse
    {
        // branch_id is intentionally not forced here — BelongsToBranch's
        // creating() hook auto-fills it from the creator's own branch for
        // staff; admins (who have none) must supply it explicitly, and
        // StoreClientRequest already validates/requires that for them.
        Client::create([
            ...$request->validated(),
            'created_by' => $request->user()->id,
        ]);

        return to_route('clients.index');
    }

    public function update(UpdateClientRequest $request, Client $client): RedirectResponse
    {
        $client->update($request->validated());

        return to_route('clients.index');
    }

    public function destroy(Client $client): RedirectResponse
    {
        $client->delete();

        return to_route('clients.index');
    }
}
