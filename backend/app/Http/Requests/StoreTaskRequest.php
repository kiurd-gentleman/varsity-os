<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('tasks');
    }

    /** The frontend always submits these, even blank — normalize to null. */
    protected function prepareForValidation(): void
    {
        foreach (['assignee_id', 'due_at', 'branch_id'] as $field) {
            $this->merge([$field => $this->filled($field) ? $this->input($field) : null]);
        }
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'related_type' => ['nullable', Rule::in(['lead'])],
            'related_id' => ['nullable', 'integer'],
            'assignee_id' => ['nullable', 'exists:users,id'],
            'due_at' => ['nullable', 'date'],
            'priority' => ['required', Rule::in(['low', 'med', 'high'])],
            // Only users without their own branch (admins) need to pick one —
            // staff get branch_id auto-assigned from their account instead.
            'branch_id' => [Rule::requiredIf(fn () => $this->user()?->branch_id === null), 'nullable', 'exists:branches,id'],
        ];
    }
}