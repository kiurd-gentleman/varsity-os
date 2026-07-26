<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

#[Fillable([
    'template_id', 'category', 'type', 'subject_name', 'subject_user_id', 'subject_type',
    'filled_body', 'status', 'expiry_date', 'branch_id', 'created_by',
])]
class Agreement extends Model
{
    use HasFactory, LogsActivity;

    protected function casts(): array
    {
        return ['expiry_date' => 'date'];
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(AgreementTemplate::class);
    }

    /** Staff (Employee category) or partner/aggregator (Agent/Partner category). */
    public function subjectUser(): MorphTo
    {
        return $this->morphTo(name: 'subjectUser', type: 'subject_type', id: 'subject_user_id');
    }

    public function isExpired(): bool
    {
        return (bool) $this->expiry_date?->isPast();
    }
}