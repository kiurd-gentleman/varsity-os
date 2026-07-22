<?php

namespace App\Http\Requests;

use App\Models\AgreementTemplate;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAgreementTemplateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewAgreements');
    }

    /** Radix Switch posts a real boolean, but only when touched — default it when absent. */
    protected function prepareForValidation(): void
    {
        $this->merge(['is_active' => $this->boolean('is_active', true)]);
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::in(AgreementTemplate::CATEGORIES)],
            'type' => ['required', Rule::in(AgreementTemplate::TYPES)],
            'body' => ['required', 'string'],
            'is_active' => ['boolean'],
        ];
    }
}