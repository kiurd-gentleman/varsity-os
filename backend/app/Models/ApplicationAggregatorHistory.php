<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['application_id', 'aggregator_id', 'action', 'performed_by', 'note'])]
class ApplicationAggregatorHistory extends Model
{
    const UPDATED_AT = null;

    protected $table = 'application_aggregator_history';
}
