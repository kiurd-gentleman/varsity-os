<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreApplicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('clients');
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'exists:clients,id'],
            'university_id' => ['required', 'exists:universities,id'],
            'course_id' => ['nullable', 'exists:courses,id'],
            'intake' => ['nullable', 'string', 'max:255'],
            'deadline' => ['nullable', 'date'],
        ];
    }
}
