<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('clients');
    }

    /**
     * The frontend always submits these, even blank. Laravel's 'nullable'
     * only skips validating the OTHER rules for an empty string — it does
     * NOT turn the value into an actual null in validated() — so a blank
     * date/numeric field reaches Client::create() as '' and Postgres
     * rejects it for those column types. Normalize explicitly instead.
     */
    protected function prepareForValidation(): void
    {
        foreach (['assigned_to', 'branch_id', 'dob', 'ielts', 'pte', 'passport_expiry', 'budget'] as $field) {
            $this->merge([$field => $this->filled($field) ? $this->input($field) : null]);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'dob' => ['nullable', 'date'],
            'address' => ['nullable', 'string'],
            'ielts' => ['nullable', 'numeric', 'min:0', 'max:9'],
            'pte' => ['nullable', 'numeric', 'min:0', 'max:90'],
            'passport_no' => ['nullable', 'string', 'max:50'],
            'passport_expiry' => ['nullable', 'date', 'after:today'],
            'budget' => ['nullable', 'numeric', 'min:0'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            // Only users without their own branch (admins) need to pick one —
            // staff get branch_id auto-assigned from their account instead.
            'branch_id' => [Rule::requiredIf(fn () => $this->user()?->branch_id === null), 'nullable', 'exists:branches,id'],
        ];
    }
}
