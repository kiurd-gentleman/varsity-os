<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUniversityRequest;
use App\Models\University;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UniversityController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('course-finder/universities', [
            'universities' => $this->filteredQuery($request)->withCount('courses')->paginate(10)->withQueryString(),
            'filters' => $request->only('q'),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filteredQuery($request)->withCount('courses')->get());
    }

    private function filteredQuery(Request $request)
    {
        return University::query()
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                $q->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('country', 'like', $term));
            })
            ->orderBy('name');
    }

    public function store(StoreUniversityRequest $request): RedirectResponse
    {
        University::create($request->validated());

        return to_route('universities.index');
    }

    public function update(StoreUniversityRequest $request, University $university): RedirectResponse
    {
        $university->update($request->validated());

        return to_route('universities.index');
    }

    public function destroy(University $university): RedirectResponse
    {
        $university->delete();

        return to_route('universities.index');
    }
}