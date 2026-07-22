<?php

namespace App\Services;

use App\Models\Application;
use App\Models\Client;
use App\Models\Course;
use App\Models\CourseRanking;
use App\Models\CourseRankingItem;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Ported from courseRankingEngine.js. confirmRanking's fan-out (create an
 * Application per ranked course + assign an aggregator + write history) is
 * wrapped in one DB transaction here — the old app did this as sequential
 * awaits with no rollback, so a failure partway through left the system in
 * an inconsistent state (some applications created, others not). Here it's
 * all-or-nothing.
 */
class CourseRankingService
{
    public function __construct(private readonly AggregatorAssignmentService $aggregatorAssignment) {}

    public function getOrCreate(Client $client): CourseRanking
    {
        return CourseRanking::firstOrCreate(['client_id' => $client->id], ['status' => 'draft']);
    }

    public function addCourse(CourseRanking $ranking, Course $course): CourseRankingItem
    {
        $nextPosition = ($ranking->items()->max('position') ?? 0) + 1;

        return CourseRankingItem::create([
            'course_ranking_id' => $ranking->id,
            'course_id' => $course->id,
            'position' => $nextPosition,
        ]);
    }

    public function removeCourse(CourseRankingItem $item): void
    {
        $item->delete();
    }

    public function reorder(CourseRanking $ranking, array $orderedItemIds): void
    {
        DB::transaction(function () use ($orderedItemIds) {
            foreach ($orderedItemIds as $position => $itemId) {
                CourseRankingItem::where('id', $itemId)->update(['position' => $position + 1]);
            }
        });
    }

    public function lock(CourseRanking $ranking): CourseRanking
    {
        $ranking->update(['status' => 'locked', 'locked_at' => now()]);

        return $ranking;
    }

    public function unlock(CourseRanking $ranking): CourseRanking
    {
        $ranking->update(['status' => 'draft', 'locked_at' => null]);

        return $ranking;
    }

    /**
     * The transactional fan-out: for each ranked course, ensure the client
     * has an Application to that course's university (creating one if
     * needed) and let AggregatorAssignmentService lock the mapped
     * aggregator. All applications are created, or none are.
     */
    public function confirm(CourseRanking $ranking): Collection
    {
        return DB::transaction(function () use ($ranking) {
            $applications = collect();

            foreach ($ranking->items()->with('course')->get() as $item) {
                $application = Application::firstOrCreate(
                    ['client_id' => $ranking->client_id, 'university_id' => $item->course->university_id, 'course_id' => $item->course_id],
                    ['branch_id' => $ranking->client->branch_id],
                );

                $this->aggregatorAssignment->assign($application);
                $applications->push($application);
            }

            $ranking->update(['status' => 'confirmed', 'confirmed_at' => now()]);

            return $applications;
        });
    }

    /** SLA check: rankings locked for 72h+ that haven't been confirmed. Intended for a scheduled job. */
    public function overdueRankings()
    {
        return CourseRanking::where('status', 'locked')
            ->where('locked_at', '<=', now()->subHours(72))
            ->get();
    }
}
