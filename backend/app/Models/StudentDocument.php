<?php

namespace App\Models;

use App\Models\Admin\User;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['client_id', 'type', 'file_path', 'file_name', 'mime', 'size', 'status', 'reject_reason', 'expiry_date', 'verified_by'])]
class StudentDocument extends Model
{
    use HasFactory, LogsActivity;

    public const TYPES = ['passport', 'certificate', 'ielts', 'sop', 'bank', 'sponsor', 'offer', 'other'];

    protected function casts(): array
    {
        return ['expiry_date' => 'date'];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function overrides(): HasMany
    {
        return $this->hasMany(DocumentStatusOverride::class);
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /**
     * The Universal Document SSOT resolver, ported from documentEngine.js's
     * resolveStatusForApplication — a per-application override wins over the
     * document's canonical status, so the same physical upload can be
     * approved for one application and rejected for another.
     */
    public function statusForApplication(?int $applicationId): string
    {
        if ($applicationId) {
            $override = $this->overrides->firstWhere('application_id', $applicationId);
            if ($override) {
                return $override->status;
            }
        }

        return $this->status;
    }
}
