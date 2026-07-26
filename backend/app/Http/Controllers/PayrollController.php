<?php

namespace App\Http\Controllers;

use App\Models\Salary;
use App\Models\Admin\User;
use App\Services\PayrollService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class PayrollController extends Controller
{
    public function __construct(private readonly PayrollService $payroll) {}

    public function index(Request $request): Response
    {
        abort_if(! $request->user()->can('manageSalary'), 403);

        return Inertia::render('payroll/index', [
            'salaries' => $this->filteredQuery($request)->paginate(10)->withQueryString(),
            'filters' => $request->only('q'),
            'employees' => User::whereIn('role', ['admin', 'staff'])->get(['id', 'name']),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        abort_if(! $request->user()->can('manageSalary'), 403);

        return response()->json($this->filteredQuery($request)->get());
    }

    private function filteredQuery(Request $request)
    {
        return Salary::query()
            ->with(['user:id,name', 'deductions'])
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                $q->whereHas('user', fn ($u) => $u->where('name', 'like', $term));
            })
            ->latest('month');
    }

    public function store(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->can('manageSalary'), 403);

        $data = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'month' => ['required', 'date'],
            'basic' => ['required', 'numeric', 'min:0'],
            'late_minutes' => ['nullable', 'integer', 'min:0'],
            'leave_without_notice_days' => ['nullable', 'integer', 'min:0'],
            'target_achieved' => ['boolean'],
            'extra_bonus' => ['nullable', 'numeric', 'min:0'],
            'extra_deduction' => ['nullable', 'numeric', 'min:0'],
        ]);

        $employee = User::findOrFail($data['user_id']);
        $this->payroll->generate($employee, Carbon::parse($data['month']), $data, $request->user());

        return back();
    }

    public function finalize(Request $request, Salary $salary): RedirectResponse
    {
        abort_if(! $request->user()->can('manageSalary'), 403);
        $this->payroll->finalize($salary);

        return back();
    }

    public function markPaid(Request $request, Salary $salary): RedirectResponse
    {
        abort_if(! $request->user()->can('manageSalary'), 403);
        $this->payroll->markPaid($salary);

        return back();
    }
}
