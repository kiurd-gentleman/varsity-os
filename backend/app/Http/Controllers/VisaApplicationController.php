<?php

namespace App\Http\Controllers;

use App\Models\Application;
use App\Models\VisaApplication;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class VisaApplicationController extends Controller
{
    public function store(Request $request, Application $application): RedirectResponse
    {
        abort_if(! $request->user()->can('clients'), 403);

        VisaApplication::updateOrCreate(['application_id' => $application->id], []);

        return to_route('applications.show', $application);
    }

    public function update(Request $request, VisaApplication $visaApplication): RedirectResponse
    {
        abort_if(! $request->user()->can('clients'), 403);

        $data = $request->validate([
            'stage' => ['sometimes', 'required', Rule::in(VisaApplication::STAGES)],
            'appointment_date' => ['nullable', 'date'],
            'decision' => ['sometimes', 'required', Rule::in(['pending', 'approved', 'refused'])],
            'refusal_reason' => ['nullable', 'string', 'max:255', 'required_if:decision,refused'],
            'deadline' => ['nullable', 'date'],
        ]);

        $visaApplication->update($data);

        return to_route('applications.show', $visaApplication->application);
    }

    public function reapply(Request $request, VisaApplication $visaApplication): RedirectResponse
    {
        abort_if(! $request->user()->can('clients'), 403);

        $visaApplication->reapply();

        return to_route('applications.show', $visaApplication->application);
    }
}
