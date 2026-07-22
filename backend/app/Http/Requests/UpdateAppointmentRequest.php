<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAppointmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('appointments');
    }

    /**
     * lead_id/staff_id are nullable FKs — a blank submission means "clear
     * it", normalized to null. branch_id is NOT NULL, so a blank submission
     * there means "leave it alone" and the key is dropped entirely rather
     * than nulled (only admins without their own branch ever populate it).
     */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'lead_id' => $this->filled('lead_id') ? $this->input('lead_id') : null,
            'staff_id' => $this->filled('staff_id') ? $this->input('staff_id') : null,
        ]);

        if (! $this->filled('branch_id')) {
            $this->request->remove('branch_id');
        }
    }

    public function rules(): array
    {
        return [
            'purpose' => ['sometimes', 'required', 'string', 'max:255'],
            'lead_id' => ['nullable', 'exists:leads,id'],
            'staff_id' => ['nullable', 'exists:users,id'],
            'scheduled_at' => ['sometimes', 'required', 'date'],
            'status' => ['sometimes', 'required', Rule::in(['pending', 'confirmed', 'completed', 'cancelled'])],
            'meeting_link' => ['nullable', 'url', 'max:2048'],
            'notes' => ['nullable', 'string'],
            'branch_id' => ['sometimes', 'exists:branches,id'],
        ];
    }
}