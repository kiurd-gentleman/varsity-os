<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('tasks');
    }

    /**
     * assignee_id/due_at are nullable — a blank submission means "clear it".
     * branch_id is NOT NULL, so a blank submission there means "leave it
     * alone" and the key is dropped rather than nulled (only admins without
     * their own branch ever populate it).
     */
    protected function prepareForValidation(): void
    {
        foreach (['assignee_id', 'due_at'] as $field) {
            $this->merge([$field => $this->filled($field) ? $this->input($field) : null]);
        }

        if (! $this->filled('branch_id')) {
            $this->request->remove('branch_id');
        }
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'assignee_id' => ['nullable', 'exists:users,id'],
            'due_at' => ['nullable', 'date'],
            'priority' => ['sometimes', 'required', Rule::in(['low', 'med', 'high'])],
            'status' => ['sometimes', 'required', Rule::in(['open', 'done', 'cancelled'])],
            'branch_id' => ['sometimes', 'exists:branches,id'],
        ];
    }
}