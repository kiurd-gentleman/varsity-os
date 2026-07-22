<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAppointmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('appointments');
    }

    /** The frontend always submits these, even blank — normalize to null. */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'lead_id' => $this->filled('lead_id') ? $this->input('lead_id') : null,
            'staff_id' => $this->filled('staff_id') ? $this->input('staff_id') : null,
            'branch_id' => $this->filled('branch_id') ? $this->input('branch_id') : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'purpose' => ['required', 'string', 'max:255'],
            'lead_id' => ['nullable', 'exists:leads,id'],
            'staff_id' => ['nullable', 'exists:users,id'],
            'scheduled_at' => ['required', 'date'],
            'meeting_link' => ['nullable', 'url', 'max:2048'],
            'notes' => ['nullable', 'string'],
            // Only users without their own branch (admins) need to pick one —
            // staff get branch_id auto-assigned from their account instead.
            'branch_id' => [Rule::requiredIf(fn () => $this->user()?->branch_id === null), 'nullable', 'exists:branches,id'],
        ];
    }
}