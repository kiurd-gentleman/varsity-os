<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUtmLinkRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('marketing');
    }

    /** The frontend always submits branch_id, even blank — normalize to null. */
    protected function prepareForValidation(): void
    {
        $this->merge(['branch_id' => $this->filled('branch_id') ? $this->input('branch_id') : null]);
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'base_url' => ['required', 'url', 'max:2048'],
            'utm_source' => ['required', 'string', 'max:100'],
            'utm_medium' => ['required', 'string', 'max:100'],
            'utm_campaign' => ['required', 'string', 'max:100'],
            'utm_content' => ['nullable', 'string', 'max:100'],
            'branch_id' => ['nullable', 'exists:branches,id'],
        ];
    }
}