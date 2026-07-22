<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Append-only: no update()/delete() is ever called on this model anywhere
 * in the app. See the migration for the note on DB-level enforcement.
 */
#[Fillable(['financial_item_id', 'type', 'debit', 'credit', 'description', 'created_by'])]
class FinancialLedgerEntry extends Model
{
    const UPDATED_AT = null;

    protected $table = 'financial_ledger';

    protected function casts(): array
    {
        return ['debit' => 'decimal:2', 'credit' => 'decimal:2'];
    }

    public function financialItem(): BelongsTo
    {
        return $this->belongsTo(FinancialItem::class);
    }
}
