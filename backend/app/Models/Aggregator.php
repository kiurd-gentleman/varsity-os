<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Phase 3 scope: basic profile CRUD only. Team logins, contacts, commission
 * sheets, and the university-assignment engine are built in Phase 4-5.
 */
#[Fillable(['name', 'company', 'country', 'contact_email', 'contact_phone', 'status', 'branch_id'])]
class Aggregator extends Model
{
    use HasFactory, SoftDeletes;
}