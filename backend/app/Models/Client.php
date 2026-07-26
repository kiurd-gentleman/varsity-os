<?php

namespace App\Models;

use App\Models\Admin\User;
use App\Models\Concerns\BelongsToBranch;
use App\Models\Concerns\LogsActivity;
use App\Models\Student\User as StudentUser;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;

#[Fillable([
    'lead_id', 'user_id', 'name', 'dob', 'phone', 'email', 'address', 'academic',
    'ielts', 'pte', 'passport_no', 'passport_expiry', 'target_countries', 'budget',
    'branch_id', 'assigned_to', 'status', 'created_by',
])]
class Client extends Model
{
    use BelongsToBranch, HasFactory, LogsActivity, SoftDeletes;

    public const STATUSES = ['active', 'applied', 'offer', 'visa', 'enrolled', 'inactive'];

    protected function casts(): array
    {
        return [
            'dob' => 'date',
            'academic' => 'array',
            'target_countries' => 'array',
            'ielts' => 'decimal:1',
            'pte' => 'decimal:1',
            'budget' => 'decimal:2',
            'passport_expiry' => 'date',
        ];
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /** Set only once the student has activated portal login access. */
    public function user(): BelongsTo
    {
        return $this->belongsTo(StudentUser::class);
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(StudentDocument::class);
    }

    public function courseRanking(): HasOne
    {
        return $this->hasOne(CourseRanking::class);
    }

    public function financialItems(): HasMany
    {
        return $this->hasMany(FinancialItem::class);
    }

    public function scopeVisibleTo($query, User $user)
    {
        if ($user->role === 'staff' && $user->staff_level !== 'manager') {
            return $query->where('assigned_to', $user->id);
        }

        return $query;
    }

    /**
     * Lead -> Client conversion. Ported from the old app's convertToClient —
     * copies the lead's identity fields into a new Client and marks the lead
     * Converted, all inside one transaction (the old app did this as separate
     * sequential writes with no rollback safety).
     */
    public static function convertFromLead(Lead $lead, User $convertedBy): self
    {
        return DB::transaction(function () use ($lead, $convertedBy) {
            $client = self::create([
                'lead_id' => $lead->id,
                'name' => $lead->name,
                'phone' => $lead->phone,
                'email' => $lead->email,
                'target_countries' => $lead->country_interest ? [$lead->country_interest] : null,
                'budget' => $lead->budget,
                'branch_id' => $lead->branch_id,
                'assigned_to' => $lead->assigned_to,
                'status' => 'active',
                'created_by' => $convertedBy->id,
            ]);

            $lead->update(['status' => 'Converted', 'converted_client_id' => $client->id]);

            return $client;
        });
    }
}
