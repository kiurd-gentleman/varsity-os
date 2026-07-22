<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'template_id', 'category', 'type', 'subject_name', 'subject_user_id',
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

    public function subjectUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'subject_user_id');
    }

    public function isExpired(): bool
    {
        return (bool) $this->expiry_date?->isPast();
    }
}