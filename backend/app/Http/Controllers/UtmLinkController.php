<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUtmLinkRequest;
use App\Models\Branch;
use App\Models\UtmLink;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UtmLinkController extends Controller
{
    public function index(Request $request): Response
    {
        $links = $this->filteredQuery($request)->paginate(10)->withQueryString()->through(fn (UtmLink $link) => [
            ...$link->toArray(),
            'full_url' => $link->fullUrl(),
        ]);

        return Inertia::render('marketing/utm-links', [
            'utmLinks' => $links,
            'filters' => $request->only('q'),
            'branches' => Branch::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        $links = $this->filteredQuery($request)->with('branch:id,name')->get()->map(fn (UtmLink $link) => [
            ...$link->toArray(),
            'full_url' => $link->fullUrl(),
        ]);

        return response()->json($links);
    }

    private function filteredQuery(Request $request)
    {
        return UtmLink::query()
            ->with('branch:id,name')
            ->when($request->string('q')->isNotEmpty(), fn ($q) => $q->where('name', 'like', '%'.$request->string('q').'%'))
            ->latest();
    }

    public function store(StoreUtmLinkRequest $request): RedirectResponse
    {
        UtmLink::create($request->validated());

        return to_route('utm-links.index');
    }

    public function update(StoreUtmLinkRequest $request, UtmLink $utmLink): RedirectResponse
    {
        $utmLink->update($request->validated());

        return to_route('utm-links.index');
    }

    public function destroy(UtmLink $utmLink): RedirectResponse
    {
        $utmLink->delete();

        return to_route('utm-links.index');
    }
}