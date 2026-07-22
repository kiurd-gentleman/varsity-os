<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['type', 'recipient_user_id', 'aggregator_id', 'client_id', 'amount', 'currency', 'status', 'calc_breakdown', 'branch_id', 'created_by'])]
class Commission extends Model
{
    use HasFactory, LogsActivity;

    public const TYPES = ['visa', 'referral_stage1', 'referral_stage2', 'partner_milestone', 'aggregator_release'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'calc_breakdown' => 'array'];
    }

    public function recipient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recipient_user_id');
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
