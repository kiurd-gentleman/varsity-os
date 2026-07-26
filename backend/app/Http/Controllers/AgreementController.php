<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAgreementRequest;
use App\Models\Admin\User;
use App\Models\Agreement;
use App\Models\AgreementTemplate;
use App\Services\VersionControlService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AgreementController extends Controller
{
    public function __construct(private readonly VersionControlService $versions) {}

    public function index(Request $request): Response
    {
        $templates = AgreementTemplate::where('is_active', true)->get(['id', 'name', 'category', 'type', 'body'])
            ->map(fn (AgreementTemplate $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'category' => $t->category,
                'type' => $t->type,
                'placeholders' => $t->placeholders(),
            ]);

        return Inertia::render('agreements/index', [
            'agreements' => $this->filteredQuery($request)->with(['template:id,name', 'subjectUser:id,name'])->paginate(10)->withQueryString(),
            'filters' => $request->only('q', 'category', 'type', 'status'),
            'templates' => $templates,
            'categories' => AgreementTemplate::CATEGORIES,
            'types' => AgreementTemplate::TYPES,
            // Employee-category agreements only, for now — subject_user_id is
            // polymorphic across admin_users/partner_users since the 3-table
            // split (see the 2026_07_26_210100 migration); wiring the picker
            // up to also cover partner/aggregator ("Agent"/"Partner" category
            // agreements) needs a type-tagged picker value, not just this id
            // list. Tracked as a follow-up, not silently dropped.
            'subjectUsers' => User::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filteredQuery($request)->with(['template:id,name', 'subjectUser:id,name'])->get());
    }

    private function filteredQuery(Request $request)
    {
        return Agreement::query()
            ->when($request->string('q')->isNotEmpty(), fn ($q) => $q->where('subject_name', 'like', '%'.$request->string('q').'%'))
            ->when($request->string('category')->isNotEmpty(), fn ($q) => $q->where('category', $request->string('category')))
            ->when($request->string('type')->isNotEmpty(), fn ($q) => $q->where('type', $request->string('type')))
            ->when($request->string('status')->isNotEmpty(), fn ($q) => $q->where('status', $request->string('status')))
            ->latest();
    }

    public function store(StoreAgreementRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $template = $data['template_id'] ? AgreementTemplate::find($data['template_id']) : null;

        $agreement = Agreement::create([
            'template_id' => $data['template_id'] ?? null,
            'category' => $data['category'],
            'type' => $data['type'],
            'subject_name' => $data['subject_name'],
            'subject_user_id' => $data['subject_user_id'] ?? null,
            'subject_type' => ! empty($data['subject_user_id']) ? 'admin' : null,
            'filled_body' => $template ? $template->renderBody($data['placeholders'] ?? []) : ($data['manual_body'] ?? ''),
            'status' => 'draft',
            'expiry_date' => $data['expiry_date'] ?? null,
            'branch_id' => $request->user()->branch_id,
            'created_by' => $request->user()->id,
        ]);

        $this->versions->saveVersion('agreement', $agreement->id, $agreement->toArray(), $request->user(), 'Created');

        return to_route('agreements.index');
    }

    public function update(StoreAgreementRequest $request, Agreement $agreement): RedirectResponse
    {
        $agreement->update([
            ...$request->only('category', 'type', 'subject_name', 'subject_user_id', 'expiry_date'),
            'subject_type' => $request->filled('subject_user_id') ? 'admin' : null,
        ]);

        $this->versions->saveVersion('agreement', $agreement->id, $agreement->fresh()->toArray(), $request->user(), 'Updated');

        return to_route('agreements.index');
    }

    public function history(Request $request, Agreement $agreement)
    {
        abort_if(! $request->user()->can('viewAgreements'), 403);

        return response()->json($this->versions->history('agreement', $agreement->id));
    }

    public function destroy(Agreement $agreement): RedirectResponse
    {
        $agreement->delete();

        return to_route('agreements.index');
    }
}