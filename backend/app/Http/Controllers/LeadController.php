<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreLeadRequest;
use App\Http\Requests\UpdateLeadRequest;
use App\Models\Branch;
use App\Models\Client;
use App\Models\Lead;
use App\Models\Scopes\BranchScope;
use App\Models\University;
use App\Models\Admin\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LeadController extends Controller
{
    public function index(Request $request): Response
    {
        $leads = $this->filteredQuery($request)
            ->with(['assignee:id,name', 'branch:id,name'])
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('leads/index', [
            'leads' => $leads,
            'filters' => $request->only('status', 'q'),
            'statuses' => Lead::STATUSES,
            'sources' => Lead::SOURCES,
            'healthLevels' => Lead::HEALTH_LEVELS,
            'countries' => University::query()->whereNotNull('country')->distinct()->orderBy('country')->pluck('country'),
            'assignableUsers' => User::query()->whereIn('role', ['admin', 'staff'])->get(['id', 'name']),
            // Staff always belong to exactly one branch, auto-assigned by
            // BelongsToBranch::bootBelongsToBranch() on create. Admins don't
            // belong to any branch, so leads.branch_id (NOT NULL) would never
            // get set for them unless they pick one explicitly here.
            'requiresBranch' => $request->user()->branch_id === null,
            'branches' => Branch::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    /**
     * All leads matching the current filters, unpaginated — backs the
     * PDF/Excel export buttons, which need the full filtered set rather
     * than just the visible page.
     */
    public function export(Request $request): JsonResponse
    {
        $leads = $this->filteredQuery($request)
            ->with(['assignee:id,name', 'branch:id,name'])
            ->get();

        return response()->json($leads);
    }

    private function filteredQuery(Request $request)
    {
        return Lead::query()
            ->visibleTo($request->user())
            ->when($request->string('status')->isNotEmpty(), fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                $q->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('phone', 'like', $term)->orWhere('email', 'like', $term));
            })
            ->latest();
    }

    public function store(StoreLeadRequest $request): RedirectResponse
    {
        $data = $request->safe()->except('force');

        $duplicate = Lead::withoutGlobalScope(BranchScope::class)
            ->where('phone', $data['phone'])
            ->first();

        if ($duplicate && ! $request->boolean('force')) {
            return back()->withErrors([
                'phone' => "A lead with this phone number already exists ({$duplicate->name}, #{$duplicate->id}). Submit again to add it anyway.",
            ])->withInput();
        }

        Lead::create([
            ...$data,
            'created_by' => $request->user()->id,
        ]);

        return to_route('leads.index');
    }

    public function update(UpdateLeadRequest $request, Lead $lead): RedirectResponse
    {
        $data = $request->validated();

        if (isset($data['status']) && $data['status'] !== $lead->status && ! $lead->canTransitionTo($data['status'])) {
            return back()->withErrors([
                'status' => "Cannot move a lead from \"{$lead->status}\" to \"{$data['status']}\".",
            ]);
        }

        if (($data['status'] ?? null) === 'Lost' && empty($data['lost_reason'])) {
            return back()->withErrors(['lost_reason' => 'A reason is required when marking a lead as lost.']);
        }

        $lead->update($data);

        return to_route('leads.index');
    }

    public function destroy(Lead $lead): RedirectResponse
    {
        $lead->delete();

        return to_route('leads.index');
    }

    public function convert(Request $request, Lead $lead): RedirectResponse
    {
        if ($lead->converted_client_id) {
            return back()->withErrors(['status' => 'This lead has already been converted.']);
        }

        $client = Client::convertFromLead($lead, $request->user());

        return to_route('clients.show', $client);
    }
}