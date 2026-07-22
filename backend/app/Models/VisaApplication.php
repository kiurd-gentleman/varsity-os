<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['application_id', 'stage', 'appointment_date', 'decision', 'refusal_reason', 'deadline'])]
class VisaApplication extends Model
{
    use HasFactory;

    public const STAGES = ['preparing', 'submitted', 'biometrics', 'decision'];

    protected function casts(): array
    {
        return [
            'appointment_date' => 'datetime',
            'deadline' => 'date',
        ];
    }

    public function application(): BelongsTo
    {
        return $this->belongsTo(Application::class);
    }

    public function isRefused(): bool
    {
        return $this->decision === 'refused';
    }

    /**
     * The old app treated a refusal as a dead end. Here a refusal can be
     * reopened for a fresh attempt — resets to preparing/pending, keeping the
     * refusal_reason on record for the counselor.
     */
    public function reapply(): void
    {
        $this->update(['stage' => 'preparing', 'decision' => 'pending']);
    }
}
