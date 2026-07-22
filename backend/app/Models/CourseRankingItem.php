<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['course_ranking_id', 'course_id', 'position', 'note'])]
class CourseRankingItem extends Model
{
    public function ranking(): BelongsTo
    {
        return $this->belongsTo(CourseRanking::class, 'course_ranking_id');
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }
}
