<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'client_id', 'university_id', 'course_id', 'intake', 'status', 'checklist',
    'offer_conditions', 'offer_letter_url', 'deadline', 'aggregator_id', 'assigned_to', 'branch_id',
])]
class Application extends Model
{
    use HasFactory;

    public const STATUSES = ['draft', 'submitted', 'under_review', 'offer', 'conditional_offer', 'rejected', 'withdrawn'];

    /** Ported from the old app's DEFAULT_APP_DOCS — the default checklist for any new application. */
    public const DEFAULT_CHECKLIST = [
        'Passport', 'Academic Transcripts', 'Certificates', 'IELTS/English Test',
        'Statement of Purpose (SOP)', 'Recommendation Letters', 'CV/Resume', 'Bank Statement',
    ];

    protected function casts(): array
    {
        return [
            'checklist' => 'array',
            'deadline' => 'date',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $application) {
            $application->checklist ??= array_map(
                fn (string $item) => ['name' => $item, 'status' => 'pending'],
                self::DEFAULT_CHECKLIST,
            );
        });
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function university(): BelongsTo
    {
        return $this->belongsTo(University::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function aggregator(): BelongsTo
    {
        return $this->belongsTo(Aggregator::class);
    }

    public function visaApplication(): HasOne
    {
        return $this->hasOne(VisaApplication::class);
    }

    public function checklistProgress(): float
    {
        $items = $this->checklist ?? [];
        if (empty($items)) {
            return 0;
        }
        $done = collect($items)->filter(fn ($i) => ($i['status'] ?? null) === 'done')->count();

        return round(($done / count($items)) * 100);
    }
}
