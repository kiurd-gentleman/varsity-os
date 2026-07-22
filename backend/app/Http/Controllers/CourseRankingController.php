<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\Course;
use App\Models\CourseRankingItem;
use App\Services\CourseRankingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CourseRankingController extends Controller
{
    public function __construct(private readonly CourseRankingService $rankings) {}

    public function show(Request $request, Client $client): RedirectResponse
    {
        abort_if(! $request->user()->can('coursefinder'), 403);

        $this->rankings->getOrCreate($client);

        return back();
    }

    public function addCourse(Request $request, Client $client): RedirectResponse
    {
        abort_if(! $request->user()->can('coursefinder'), 403);

        $data = $request->validate(['course_id' => ['required', 'exists:courses,id']]);
        $ranking = $this->rankings->getOrCreate($client);
        $this->rankings->addCourse($ranking, Course::findOrFail($data['course_id']));

        return back();
    }

    public function removeItem(Request $request, CourseRankingItem $item): RedirectResponse
    {
        abort_if(! $request->user()->can('coursefinder'), 403);

        $this->rankings->removeCourse($item);

        return back();
    }

    public function lock(Request $request, Client $client): RedirectResponse
    {
        abort_if(! $request->user()->can('coursefinder'), 403);

        $this->rankings->lock($this->rankings->getOrCreate($client));

        return back();
    }

    public function confirm(Request $request, Client $client): RedirectResponse
    {
        abort_if(! $request->user()->can('coursefinder'), 403);

        $this->rankings->confirm($this->rankings->getOrCreate($client));

        return to_route('clients.show', $client);
    }
}
