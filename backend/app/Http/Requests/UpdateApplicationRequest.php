<?php

namespace App\Http\Requests;

use App\Models\Application;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateApplicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('clients');
    }

    public function rules(): array
    {
        return [
            'status' => ['sometimes', 'required', Rule::in(Application::STATUSES)],
            'checklist' => ['sometimes', 'array'],
            'offer_conditions' => ['nullable', 'string'],
            'offer_letter_url' => ['nullable', 'url'],
            'deadline' => ['nullable', 'date'],
            'assigned_to' => ['nullable', 'exists:users,id'],
        ];
    }
}
