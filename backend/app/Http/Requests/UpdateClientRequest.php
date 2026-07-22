<?php

namespace App\Http\Requests;

use App\Models\Client;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('clients');
    }

    /**
     * assigned_to/dob/ielts/pte/passport_expiry/budget are all nullable
     * columns — a blank submission means "clear it". Laravel's 'nullable'
     * only skips the OTHER rules for an empty string, it doesn't turn the
     * value into a real null in validated(), so each is normalized here to
     * avoid Postgres rejecting '' for date/numeric/FK columns. branch_id is
     * NOT NULL, so a blank submission there means "leave it alone" and the
     * key is dropped entirely rather than nulled (only admins without their
     * own branch ever populate it).
     */
    protected function prepareForValidation(): void
    {
        foreach (['assigned_to', 'dob', 'ielts', 'pte', 'passport_expiry', 'budget'] as $field) {
            $this->merge([$field => $this->filled($field) ? $this->input($field) : null]);
        }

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
            'dob' => ['nullable', 'date'],
            'address' => ['nullable', 'string'],
            'ielts' => ['nullable', 'numeric', 'min:0', 'max:9'],
            'pte' => ['nullable', 'numeric', 'min:0', 'max:90'],
            'passport_no' => ['nullable', 'string', 'max:50'],
            'passport_expiry' => ['nullable', 'date'],
            'budget' => ['nullable', 'numeric', 'min:0'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'branch_id' => ['sometimes', 'exists:branches,id'],
            'status' => ['sometimes', 'required', Rule::in(Client::STATUSES)],
        ];
    }
}
