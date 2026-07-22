<?php

namespace App\Http\Requests;

use App\Models\Lead;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('leads');
    }

    /**
     * The edit form always submits `assigned_to`/`branch_id`, even for users
     * who never see those fields, so a blank value must be handled
     * explicitly rather than left as ''. `assigned_to` is nullable — '' is
     * normalized to a real null, meaning "unassigned". `branch_id` is NOT
     * NULL, so a blank submission there means "leave it alone": the key is
     * dropped entirely rather than nulled, which would fail the DB
     * constraint. Only admins without their own branch ever populate it.
     */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'assigned_to' => $this->filled('assigned_to') ? $this->input('assigned_to') : null,
        ]);

        if (! $this->filled('branch_id')) {
            $this->request->remove('branch_id');
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['sometimes', 'required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'country_interest' => ['nullable', 'string', 'max:255'],
            'course_interest' => ['nullable', 'string', 'max:255'],
            'budget' => ['nullable', 'numeric', 'min:0'],
            'source' => ['sometimes', 'required', Rule::in(Lead::SOURCES)],
            'campaign' => ['nullable', 'string', 'max:255'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            // branch_id is NOT NULL on the leads table, so this only ever
            // validates when present (admins editing a branch-less lead) —
            // deliberately not nullable, to avoid clearing it out.
            'branch_id' => ['sometimes', 'exists:branches,id'],
            'status' => ['sometimes', 'required', Rule::in(Lead::STATUSES)],
            'health' => ['nullable', Rule::in(Lead::HEALTH_LEVELS)],
            'next_follow_up_at' => ['nullable', 'date'],
            'lost_reason' => ['nullable', 'string', 'max:255'],
        ];
    }
}
