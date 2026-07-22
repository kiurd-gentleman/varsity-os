<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Immutable once issued — no update() is ever called on this model. */
#[Fillable(['financial_item_id', 'number', 'pdf_path', 'amount', 'issued_at'])]
class Invoice extends Model
{
    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'issued_at' => 'datetime'];
    }

    public function financialItem(): BelongsTo
    {
        return $this->belongsTo(FinancialItem::class);
    }
}
