<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Throwable;

#[Fillable(['name', 'country', 'level', 'description', 'tags', 'deadline_text', 'deadline_date', 'is_active'])]
class Scholarship extends Model
{
    use HasFactory, SoftDeletes;

    public const LEVELS = ['Bachelor', 'Master', 'PhD', 'Diploma', 'Any Level'];

    protected function casts(): array
    {
        return [
            'tags' => 'array',
            'deadline_date' => 'date',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Parses a deadline that may be a real date ("2026-10-01") or flexible
     * text ("October, Annual") — only the former populates deadline_date.
     */
    public static function parseDeadline(string $raw): ?string
    {
        try {
            return Carbon::parse($raw)->toDateString();
        } catch (Throwable) {
            return null;
        }
    }
}