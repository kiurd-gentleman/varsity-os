<?php

namespace App\Http\Requests;

use App\Models\AgreementTemplate;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAgreementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewAgreements');
    }

    /** The frontend always submits these, even blank — normalize to null. */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'template_id' => $this->filled('template_id') ? $this->input('template_id') : null,
            'subject_user_id' => $this->filled('subject_user_id') ? $this->input('subject_user_id') : null,
            'expiry_date' => $this->filled('expiry_date') ? $this->input('expiry_date') : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'template_id' => ['nullable', 'exists:agreement_templates,id'],
            'category' => ['required', Rule::in(AgreementTemplate::CATEGORIES)],
            'type' => ['required', Rule::in(AgreementTemplate::TYPES)],
            'subject_name' => ['required', 'string', 'max:255'],
            'subject_user_id' => ['nullable', 'exists:admin_users,id'],
            'placeholders' => ['nullable', 'array'],
            'placeholders.*' => ['nullable', 'string'],
            'manual_body' => ['nullable', 'string'],
            'expiry_date' => ['nullable', 'date'],
        ];
    }
}