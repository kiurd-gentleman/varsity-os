<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAggregatorRequest;
use App\Models\Aggregator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AggregatorController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('aggregators/index', [
            'aggregators' => $this->filteredQuery($request)->paginate(10)->withQueryString(),
            'filters' => $request->only('q'),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filteredQuery($request)->get());
    }

    private function filteredQuery(Request $request)
    {
        return Aggregator::query()
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                $q->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('company', 'like', $term));
            })
            ->latest();
    }

    public function store(StoreAggregatorRequest $request): RedirectResponse
    {
        Aggregator::create([
            ...$request->validated(),
            'branch_id' => $request->user()->branch_id,
        ]);

        return to_route('aggregators.index');
    }

    public function update(StoreAggregatorRequest $request, Aggregator $aggregator): RedirectResponse
    {
        $aggregator->update($request->validated());

        return to_route('aggregators.index');
    }

    public function destroy(Aggregator $aggregator): RedirectResponse
    {
        $aggregator->delete();

        return to_route('aggregators.index');
    }
}