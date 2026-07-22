<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['university_id', 'name', 'degree_level', 'subject', 'tuition', 'ielts_min', 'intake', 'deadline', 'is_active'])]
class Course extends Model
{
    use HasFactory;

    public const DEGREE_LEVELS = ['UG', 'PG', 'PhD', 'Diploma', 'Certificate'];

    protected function casts(): array
    {
        return [
            'tuition' => 'decimal:2',
            'ielts_min' => 'decimal:1',
            'deadline' => 'date',
            'is_active' => 'boolean',
        ];
    }

    public function university(): BelongsTo
    {
        return $this->belongsTo(University::class);
    }
}