<?php

namespace App\Http\Requests;

use App\Models\Scholarship;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreScholarshipRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('scholarships');
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'country' => ['nullable', 'string', 'max:255'],
            'level' => ['required', Rule::in(Scholarship::LEVELS)],
            'description' => ['nullable', 'string'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:100'],
            'deadline_text' => ['nullable', 'string', 'max:255'],
            'is_active' => ['boolean'],
        ];
    }
}