<?php

namespace App\Models;

use App\Models\Admin\User;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['task_id', 'from_status', 'to_status', 'changed_by'])]
class TaskStatusHistory extends Model
{
    const UPDATED_AT = null;

    protected $table = 'task_status_history';

    public function changer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}