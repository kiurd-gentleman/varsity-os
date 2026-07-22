<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreApplicationRequest;
use App\Http\Requests\UpdateApplicationRequest;
use App\Models\Application;
use App\Services\AggregatorAssignmentService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ApplicationController extends Controller
{
    public function __construct(private readonly AggregatorAssignmentService $aggregatorAssignment) {}

    public function index(): Response
    {
        return Inertia::render('applications/index', [
            'applications' => Application::with(['client:id,name', 'university:id,name,country', 'course:id,name'])
                ->latest()
                ->paginate(20),
        ]);
    }

    public function show(Application $application): Response
    {
        $application->load(['client:id,name,phone', 'university:id,name,country', 'course:id,name', 'visaApplication', 'aggregator:id,name']);

        return Inertia::render('applications/show', ['application' => $application]);
    }

    public function store(StoreApplicationRequest $request): RedirectResponse
    {
        $application = Application::create([
            ...$request->validated(),
            'branch_id' => $request->user()->branch_id,
            'assigned_to' => $request->user()->id,
        ]);

        $this->aggregatorAssignment->assign($application);

        return to_route('applications.show', $application);
    }

    public function update(UpdateApplicationRequest $request, Application $application): RedirectResponse
    {
        $data = $request->validated();

        if (($data['status'] ?? null) === 'submitted') {
            $required = collect($application->checklist ?? [])->filter(fn ($i) => ($i['status'] ?? null) !== 'done');
            if ($required->isNotEmpty()) {
                return back()->withErrors(['status' => 'All checklist items must be marked done before submitting.']);
            }
        }

        $application->update($data);

        return to_route('applications.show', $application);
    }

    public function destroy(Application $application): RedirectResponse
    {
        $application->delete();

        return to_route('applications.index');
    }
}
