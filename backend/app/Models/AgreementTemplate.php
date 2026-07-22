<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['name', 'category', 'type', 'body', 'is_active'])]
class AgreementTemplate extends Model
{
    use HasFactory;

    public const CATEGORIES = ['Student', 'Agent', 'Partner', 'University', 'Vendor', 'Employee'];

    public const TYPES = ['Service Agreement', 'Commission Agreement', 'MOU', 'NDA', 'Employment Contract', 'Franchise Agreement'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    /**
     * Ported from the old app's agreementEngine.js — pure, no I/O.
     * Mustache-style {{key}} substitution. Named renderBody() rather than
     * fill() to avoid shadowing Eloquent's own Model::fill(), which every
     * mass-assignment path (create(), factories, etc.) relies on internally.
     */
    public function renderBody(array $data): string
    {
        return preg_replace_callback('/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/', function ($matches) use ($data) {
            return $data[$matches[1]] ?? $matches[0];
        }, $this->body);
    }

    /** @return string[] unique {{placeholder}} keys used in the body */
    public function placeholders(): array
    {
        preg_match_all('/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/', $this->body, $matches);

        return array_values(array_unique($matches[1]));
    }
}