<?php

namespace App\Http\Requests;

use App\Models\Lead;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('leads');
    }

    /**
     * The frontend always submits these as '' rather than omitting them when
     * unset. Left as '', they'd reach Lead::create() as an empty string and
     * Postgres rejects '' for a bigint FK column — normalize to null so a
     * blank selection means "none" instead of a type error.
     */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'assigned_to' => $this->filled('assigned_to') ? $this->input('assigned_to') : null,
            'branch_id' => $this->filled('branch_id') ? $this->input('branch_id') : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'country_interest' => ['nullable', 'string', 'max:255'],
            'course_interest' => ['nullable', 'string', 'max:255'],
            'budget' => ['nullable', 'numeric', 'min:0'],
            'source' => ['required', Rule::in(Lead::SOURCES)],
            'health' => ['nullable', Rule::in(Lead::HEALTH_LEVELS)],
            'campaign' => ['nullable', 'string', 'max:255'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            // Only users without their own branch (admins) need to pick one —
            // staff get branch_id auto-assigned from their account instead.
            'branch_id' => [Rule::requiredIf(fn () => $this->user()?->branch_id === null), 'nullable', 'exists:branches,id'],
            'force' => ['nullable', 'boolean'],
        ];
    }
}
