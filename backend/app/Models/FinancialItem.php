<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['client_id', 'fee_type', 'amount', 'discount', 'currency', 'status', 'branch_id', 'created_by'])]
class FinancialItem extends Model
{
    use HasFactory, LogsActivity;

    public const FEE_TYPES = ['registration', 'consultancy', 'application', 'service', 'other'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'discount' => 'decimal:2'];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function ledger(): HasMany
    {
        return $this->hasMany(FinancialLedgerEntry::class)->orderBy('created_at');
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function netAmount(): float
    {
        return (float) $this->amount - (float) $this->discount;
    }

    public function totalVerifiedPaid(): float
    {
        return (float) $this->payments()->where('verification_status', 'verified')->sum('amount');
    }

    public function outstanding(): float
    {
        return max(0, $this->netAmount() - $this->totalVerifiedPaid());
    }
}
