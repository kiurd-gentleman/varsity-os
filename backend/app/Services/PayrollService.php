<?php

namespace App\Services;

use App\Models\Salary;
use App\Models\SalaryDeduction;
use App\Models\Admin\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Ported from Payroll.jsx's inline calculation — moved server-side so the
 * result is trustable/auditable instead of client-computed and merely
 * persisted. Rule constants match the old app's DEFAULT_PAYROLL_RULES;
 * these become editable via the admin Settings screen in Phase 6.
 */
class PayrollService
{
    private const LATE_PER_MINUTE = 20;

    private const GRACE_PERIOD_MINUTES = 15;

    private const LEAVE_WITHOUT_NOTICE_CUT = 1000;

    private const BONUS_ON_TARGET = 5000;

    /**
     * @param  array{basic: float, late_minutes?: int, leave_without_notice_days?: int, target_achieved?: bool, extra_bonus?: float, extra_deduction?: float}  $inputs
     */
    public function generate(User $employee, Carbon $month, array $inputs, User $createdBy): Salary
    {
        return DB::transaction(function () use ($employee, $month, $inputs, $createdBy) {
            $lateMinutes = max(0, ($inputs['late_minutes'] ?? 0) - self::GRACE_PERIOD_MINUTES);
            $lateDeduction = $lateMinutes * self::LATE_PER_MINUTE;
            $leaveDeduction = ($inputs['leave_without_notice_days'] ?? 0) * self::LEAVE_WITHOUT_NOTICE_CUT;
            $extraDeduction = $inputs['extra_deduction'] ?? 0;

            $bonus = ($inputs['target_achieved'] ?? false ? self::BONUS_ON_TARGET : 0) + ($inputs['extra_bonus'] ?? 0);
            $net = $inputs['basic'] + $bonus - $lateDeduction - $leaveDeduction - $extraDeduction;

            $salary = Salary::updateOrCreate(
                ['user_id' => $employee->id, 'month' => $month->startOfMonth()->toDateString()],
                ['basic' => $inputs['basic'], 'bonus' => $bonus, 'net' => $net, 'branch_id' => $employee->branch_id],
            );

            $salary->deductions()->delete();
            if ($lateDeduction > 0) {
                SalaryDeduction::create(['salary_id' => $salary->id, 'type' => 'late', 'minutes_or_days' => $lateMinutes, 'amount' => $lateDeduction]);
            }
            if ($leaveDeduction > 0) {
                SalaryDeduction::create([
                    'salary_id' => $salary->id, 'type' => 'leave_without_notice',
                    'minutes_or_days' => $inputs['leave_without_notice_days'] ?? 0, 'amount' => $leaveDeduction,
                ]);
            }
            if ($extraDeduction > 0) {
                SalaryDeduction::create(['salary_id' => $salary->id, 'type' => 'other', 'amount' => $extraDeduction]);
            }

            return $salary;
        });
    }

    public function finalize(Salary $salary): Salary
    {
        $salary->update(['status' => 'finalized']);

        return $salary;
    }

    public function markPaid(Salary $salary): Salary
    {
        $salary->update(['status' => 'paid']);

        return $salary;
    }
}
