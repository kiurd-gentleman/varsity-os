<?php

namespace App\Http\Requests;

use App\Models\Course;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('coursefinder');
    }

    /**
     * Radix Switch posts a real boolean, but only when touched — default it
     * when absent. tuition/ielts_min/deadline are always submitted, even
     * blank — a blank string reaches Course::create() as '' otherwise,
     * since Laravel's 'nullable' only skips the OTHER rules, it doesn't
     * null the value.
     */
    protected function prepareForValidation(): void
    {
        $this->merge(['is_active' => $this->boolean('is_active', true)]);

        foreach (['tuition', 'ielts_min', 'deadline'] as $field) {
            $this->merge([$field => $this->filled($field) ? $this->input($field) : null]);
        }
    }

    public function rules(): array
    {
        return [
            'university_id' => ['required', 'exists:universities,id'],
            'name' => ['required', 'string', 'max:255'],
            'degree_level' => ['required', Rule::in(Course::DEGREE_LEVELS)],
            'subject' => ['nullable', 'string', 'max:255'],
            'tuition' => ['nullable', 'numeric', 'min:0'],
            'ielts_min' => ['nullable', 'numeric', 'min:0', 'max:9'],
            'intake' => ['nullable', 'string', 'max:255'],
            'deadline' => ['nullable', 'date'],
            'is_active' => ['boolean'],
        ];
    }
}