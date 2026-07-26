<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAppointmentRequest;
use App\Http\Requests\UpdateAppointmentRequest;
use App\Models\Appointment;
use App\Models\Branch;
use App\Models\Lead;
use App\Models\Admin\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AppointmentController extends Controller
{
    public function index(Request $request): Response
    {
        $appointments = $this->filteredQuery($request)
            ->with(['lead:id,name', 'staff:id,name'])
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('appointments/index', [
            'appointments' => $appointments,
            'filters' => $request->only('q'),
            'leads' => Lead::query()->latest()->limit(100)->get(['id', 'name']),
            'staffUsers' => User::whereIn('role', ['admin', 'staff'])->get(['id', 'name']),
            // Same branch-picker pattern as Leads: staff get branch_id
            // auto-assigned from their account (BelongsToBranch), admins
            // don't have one and must pick it explicitly.
            'requiresBranch' => $request->user()->branch_id === null,
            'branches' => Branch::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        $appointments = $this->filteredQuery($request)->with(['lead:id,name', 'staff:id,name'])->get();

        return response()->json($appointments);
    }

    private function filteredQuery(Request $request)
    {
        return Appointment::query()
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                $q->where('purpose', 'like', $term);
            })
            ->orderBy('scheduled_at');
    }

    public function store(StoreAppointmentRequest $request): RedirectResponse
    {
        Appointment::create($request->validated());

        return to_route('appointments.index');
    }

    public function update(UpdateAppointmentRequest $request, Appointment $appointment): RedirectResponse
    {
        $appointment->update($request->validated());

        return to_route('appointments.index');
    }

    public function destroy(Appointment $appointment): RedirectResponse
    {
        $appointment->delete();

        return to_route('appointments.index');
    }
}