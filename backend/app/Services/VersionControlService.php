<?php

namespace App\Services;

use App\Models\DocumentVersion;
use App\Models\Admin\User;
use App\Models\VersionCounter;
use Illuminate\Support\Facades\DB;

/**
 * Ported from versionControl.js. The old app computed the next version as
 * `existing.length + 1` — a read-then-write race under concurrent edits
 * (two simultaneous saves can read the same count and both write "version
 * 3"). Here the counter is a dedicated row locked with SELECT ... FOR UPDATE
 * inside a transaction, so concurrent callers serialize instead of racing.
 */
class VersionControlService
{
    public function saveVersion(string $targetType, int $targetId, array $data, User $changedBy, ?string $reason = null): DocumentVersion
    {
        return DB::transaction(function () use ($targetType, $targetId, $data, $changedBy, $reason) {
            $counter = VersionCounter::where('target_type', $targetType)
                ->where('target_id', $targetId)
                ->lockForUpdate()
                ->first();

            if (! $counter) {
                // First version for this target — insert-or-ignore races are
                // still possible on the very first row, so rely on the
                // primary key to reject a duplicate concurrent insert.
                try {
                    VersionCounter::create(['target_type' => $targetType, 'target_id' => $targetId, 'next_version' => 1]);
                } catch (\Illuminate\Database\QueryException) {
                    // Another request beat us to the first row — fall through and re-lock it.
                }
                $counter = VersionCounter::where('target_type', $targetType)->where('target_id', $targetId)->lockForUpdate()->first();
            }

            $versionNumber = $counter->next_version;
            $counter->increment('next_version');

            return DocumentVersion::create([
                'target_type' => $targetType,
                'target_id' => $targetId,
                'version_number' => $versionNumber,
                'data' => $data,
                'changed_by' => $changedBy->id,
                'reason' => $reason,
            ]);
        });
    }

    public function history(string $targetType, int $targetId)
    {
        return DocumentVersion::where('target_type', $targetType)
            ->where('target_id', $targetId)
            ->orderByDesc('version_number')
            ->get();
    }
}
