<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreScholarshipRequest;
use App\Http\Requests\UpdateScholarshipRequest;
use App\Models\Scholarship;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ScholarshipController extends Controller
{
    public function index(Request $request): Response
    {
        $scholarships = $this->filteredQuery($request)->paginate(10)->withQueryString();

        return Inertia::render('scholarships/index', [
            'scholarships' => $scholarships,
            'filters' => $request->only('q'),
            'levels' => Scholarship::LEVELS,
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filteredQuery($request)->get());
    }

    private function filteredQuery(Request $request)
    {
        return Scholarship::query()
            ->when($request->string('q')->isNotEmpty(), fn ($q) => $q->where('name', 'like', '%'.$request->string('q').'%'))
            ->orderByRaw('deadline_date IS NULL, deadline_date asc');
    }

    public function store(StoreScholarshipRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $data['deadline_date'] = isset($data['deadline_text']) ? Scholarship::parseDeadline($data['deadline_text']) : null;

        Scholarship::create($data);

        return to_route('scholarships.index');
    }

    public function update(UpdateScholarshipRequest $request, Scholarship $scholarship): RedirectResponse
    {
        $data = $request->validated();
        if (isset($data['deadline_text'])) {
            $data['deadline_date'] = Scholarship::parseDeadline($data['deadline_text']);
        }

        $scholarship->update($data);

        return to_route('scholarships.index');
    }

    public function destroy(Scholarship $scholarship): RedirectResponse
    {
        $scholarship->delete();

        return to_route('scholarships.index');
    }
}