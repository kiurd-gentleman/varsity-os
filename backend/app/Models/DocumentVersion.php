<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['target_type', 'target_id', 'version_number', 'data', 'changed_by', 'reason'])]
class DocumentVersion extends Model
{
    const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['data' => 'array'];
    }
}
