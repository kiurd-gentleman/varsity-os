<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class VersionCounter extends Model
{
    public $incrementing = false;

    public $timestamps = false;

    protected $primaryKey = null;

    protected $fillable = ['target_type', 'target_id', 'next_version'];
}
