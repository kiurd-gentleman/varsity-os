<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAgreementTemplateRequest;
use App\Models\AgreementTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AgreementTemplateController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('agreements/templates', [
            'templates' => $this->filteredQuery($request)->paginate(10)->withQueryString(),
            'filters' => $request->only('q'),
            'categories' => AgreementTemplate::CATEGORIES,
            'types' => AgreementTemplate::TYPES,
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filteredQuery($request)->get());
    }

    private function filteredQuery(Request $request)
    {
        return AgreementTemplate::query()
            ->when($request->string('q')->isNotEmpty(), fn ($q) => $q->where('name', 'like', '%'.$request->string('q').'%'))
            ->latest();
    }

    public function store(StoreAgreementTemplateRequest $request): RedirectResponse
    {
        AgreementTemplate::create($request->validated());

        return to_route('agreement-templates.index');
    }

    public function update(StoreAgreementTemplateRequest $request, AgreementTemplate $agreementTemplate): RedirectResponse
    {
        $agreementTemplate->update($request->validated());

        return to_route('agreement-templates.index');
    }

    public function destroy(AgreementTemplate $agreementTemplate): RedirectResponse
    {
        $agreementTemplate->delete();

        return to_route('agreement-templates.index');
    }
}