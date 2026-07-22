<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['salary_id', 'type', 'minutes_or_days', 'amount', 'note'])]
class SalaryDeduction extends Model
{
    protected function casts(): array
    {
        return ['minutes_or_days' => 'decimal:2', 'amount' => 'decimal:2'];
    }

    public function salary(): BelongsTo
    {
        return $this->belongsTo(Salary::class);
    }
}
