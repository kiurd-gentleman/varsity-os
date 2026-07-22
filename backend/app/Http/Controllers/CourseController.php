<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCourseRequest;
use App\Models\Course;
use App\Models\University;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CourseController extends Controller
{
    public function index(Request $request): Response
    {
        $courses = $this->filteredQuery($request)
            ->with('university:id,name,country')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('course-finder/index', [
            'courses' => $courses,
            'filters' => $request->only('q', 'country', 'subject', 'max_budget', 'max_ielts'),
            'countries' => University::query()->distinct()->orderBy('country')->pluck('country'),
            'universities' => University::where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'degreeLevels' => Course::DEGREE_LEVELS,
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filteredQuery($request)->with('university:id,name,country')->get());
    }

    private function filteredQuery(Request $request)
    {
        return Course::query()
            ->where('is_active', true)
            ->when($request->string('q')->isNotEmpty(), fn ($q) => $q->where('name', 'like', '%'.$request->string('q').'%'))
            ->when($request->string('country')->isNotEmpty(), fn ($q) => $q->whereHas(
                'university',
                fn ($u) => $u->where('country', $request->string('country'))
            ))
            ->when($request->string('subject')->isNotEmpty(), fn ($q) => $q->where('subject', 'like', '%'.$request->string('subject').'%'))
            ->when($request->input('max_budget'), fn ($q, $max) => $q->where('tuition', '<=', $max))
            ->when($request->input('max_ielts'), fn ($q, $max) => $q->where('ielts_min', '<=', $max))
            ->orderBy('tuition');
    }

    public function store(StoreCourseRequest $request): RedirectResponse
    {
        Course::create($request->validated());

        return to_route('courses.index');
    }

    public function update(StoreCourseRequest $request, Course $course): RedirectResponse
    {
        $course->update($request->validated());

        return to_route('courses.index');
    }

    public function destroy(Course $course): RedirectResponse
    {
        $course->delete();

        return to_route('courses.index');
    }
}