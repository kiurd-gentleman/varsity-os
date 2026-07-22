<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreBannerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('marketing');
    }

    /**
     * Radix Switch posts a real boolean, but only when touched — default it
     * when absent. starts_at/ends_at are always submitted, even blank — a
     * blank string reaches Banner::create() as '' otherwise, since Laravel's
     * 'nullable' only skips the OTHER rules, it doesn't null the value.
     */
    protected function prepareForValidation(): void
    {
        $this->merge(['is_active' => $this->boolean('is_active', true)]);

        foreach (['starts_at', 'ends_at'] as $field) {
            $this->merge([$field => $this->filled($field) ? $this->input($field) : null]);
        }
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'image_url' => ['nullable', 'url', 'max:2048'],
            'link_url' => ['nullable', 'url', 'max:2048'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['boolean'],
        ];
    }
}