<?php

namespace App\Services;

use App\Models\Application;
use App\Models\ApplicationAggregatorHistory;
use App\Models\UniversityAggregator;
use App\Models\Admin\User;
use Illuminate\Support\Facades\DB;

/**
 * Locks an aggregator to an application based on the university it targets,
 * with an immutable audit trail — replaces two independent, inconsistent
 * implementations of this same rule in the old app (one in Clients.jsx, one
 * inlined in courseRankingEngine.js). Shared by ApplicationController and,
 * from Phase 5 on, CourseRankingService's confirm-fan-out.
 */
class AggregatorAssignmentService
{
    /**
     * Assigns the mapped aggregator for the application's university, if one
     * exists and the application isn't already locked to one. Idempotent.
     */
    public function assign(Application $application): Application
    {
        if ($application->aggregator_id) {
            return $application;
        }

        $mapping = UniversityAggregator::where('university_id', $application->university_id)->first();
        if (! $mapping) {
            return $application;
        }

        return DB::transaction(function () use ($application, $mapping) {
            $application->update(['aggregator_id' => $mapping->aggregator_id]);

            ApplicationAggregatorHistory::create([
                'application_id' => $application->id,
                'aggregator_id' => $mapping->aggregator_id,
                'action' => 'locked',
                'note' => 'Auto-assigned from university mapping',
            ]);

            return $application;
        });
    }

    /**
     * Admin-only override: unlocks the current aggregator (if any) and locks
     * a new one, recording both events in history.
     */
    public function override(Application $application, ?int $aggregatorId, User $performedBy, ?string $note = null): Application
    {
        return DB::transaction(function () use ($application, $aggregatorId, $performedBy, $note) {
            if ($application->aggregator_id) {
                ApplicationAggregatorHistory::create([
                    'application_id' => $application->id,
                    'aggregator_id' => $application->aggregator_id,
                    'action' => 'unlocked',
                    'performed_by' => $performedBy->id,
                    'note' => $note,
                ]);
            }

            $application->update(['aggregator_id' => $aggregatorId]);

            if ($aggregatorId) {
                ApplicationAggregatorHistory::create([
                    'application_id' => $application->id,
                    'aggregator_id' => $aggregatorId,
                    'action' => 'overridden',
                    'performed_by' => $performedBy->id,
                    'note' => $note,
                ]);
            }

            return $application;
        });
    }
}
