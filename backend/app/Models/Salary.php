<?php

namespace App\Models;

use App\Models\Admin\User;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['user_id', 'month', 'basic', 'bonus', 'net', 'status', 'branch_id'])]
class Salary extends Model
{
    use HasFactory, LogsActivity;

    protected function casts(): array
    {
        return ['month' => 'date', 'basic' => 'decimal:2', 'bonus' => 'decimal:2', 'net' => 'decimal:2'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function deductions(): HasMany
    {
        return $this->hasMany(SalaryDeduction::class);
    }
}
