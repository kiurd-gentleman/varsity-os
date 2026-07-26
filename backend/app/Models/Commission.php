<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

#[Fillable(['type', 'recipient_user_id', 'recipient_type', 'aggregator_id', 'client_id', 'amount', 'currency', 'status', 'calc_breakdown', 'branch_id', 'created_by'])]
class Commission extends Model
{
    use HasFactory, LogsActivity;

    public const TYPES = ['visa', 'referral_stage1', 'referral_stage2', 'partner_milestone', 'aggregator_release'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'calc_breakdown' => 'array'];
    }

    /** Staff (referral bonus) or partner (referral/milestone commission). Aggregators are tracked via aggregator_id instead. */
    public function recipient(): MorphTo
    {
        return $this->morphTo(name: 'recipient', type: 'recipient_type', id: 'recipient_user_id');
    }

    public function aggregator(): BelongsTo
    {
        return $this->belongsTo(Aggregator::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }
}
