<?php

namespace App\Models;

use App\Models\Admin\User;

use App\Models\Concerns\BelongsToBranch;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable([
    'name', 'phone', 'email', 'country_interest', 'course_interest', 'budget',
    'source', 'campaign', 'branch_id', 'assigned_to', 'status', 'health',
    'next_follow_up_at', 'lost_reason', 'created_by',
])]
class Lead extends Model
{
    use BelongsToBranch, HasFactory, SoftDeletes;

    public const STATUSES = ['New', 'Contacted', 'Counseling', 'Interested', 'Documents', 'Ready to Convert', 'Converted', 'Lost'];

    public const SOURCES = ['Facebook', 'Walk-in', 'Referral', 'Website', 'WhatsApp', 'Agent', 'Coaching Partner', 'Other'];

    public const HEALTH_LEVELS = ['hot', 'warm', 'cold'];

    /** @var array<string, array<string>> valid next statuses per current status */
    public const TRANSITIONS = [
        'New' => ['Contacted', 'Lost'],
        'Contacted' => ['Counseling', 'Lost'],
        'Counseling' => ['Interested', 'Lost'],
        'Interested' => ['Documents', 'Lost'],
        'Documents' => ['Ready to Convert', 'Lost'],
        'Ready to Convert' => ['Converted', 'Lost'],
        'Converted' => [],
        'Lost' => [],
    ];

    public function canTransitionTo(string $status): bool
    {
        return in_array($status, self::TRANSITIONS[$this->status] ?? [], true);
    }

    protected function casts(): array
    {
        return [
            'budget' => 'decimal:2',
            'next_follow_up_at' => 'datetime',
        ];
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Staff (associate/intern) see only their own assigned leads; managers and
     * admins see everything the branch scope already lets through.
     */
    public function scopeVisibleTo($query, User $user)
    {
        if ($user->role === 'staff' && $user->staff_level !== 'manager') {
            return $query->where('assigned_to', $user->id);
        }

        return $query;
    }
}
