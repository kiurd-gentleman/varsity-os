<?php

namespace App\Models;

use App\Models\Admin\User;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'financial_item_id', 'amount', 'method', 'receipt_no', 'verification_status',
    'verified_by', 'gateway_transaction_id', 'branch_id', 'note', 'created_by',
])]
class Payment extends Model
{
    use HasFactory, LogsActivity;

    public const METHODS = ['cash', 'bank', 'mobile', 'card'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2'];
    }

    public function financialItem(): BelongsTo
    {
        return $this->belongsTo(FinancialItem::class);
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}
