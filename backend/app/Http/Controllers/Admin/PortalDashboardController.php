<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin\User;
use App\Models\Branch;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The admin/staff portal's own dashboard (route: /dashboard) — not to be
 * confused with Admin\DashboardController, the settings-gated /admin shell
 * index page. One route, a different Inertia view for the admin role vs.
 * any staff_level (admin/dashboard, admin/staff-dashboard).
 */
class PortalDashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        return match ($user->role) {
            'admin' => $this->admin(),
            'staff' => $this->staff($user),
        };
    }

    private function admin(): Response
    {
        $usersByRole = User::query()
            ->selectRaw('role, staff_level, count(*) as total')
            ->groupBy('role', 'staff_level')
            ->get();

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'totalUsers' => User::count(),
                'totalBranches' => Branch::count(),
                'activeBranches' => Branch::where('status', 'active')->count(),
            ],
            'usersByRole' => $usersByRole,
        ]);
    }

    private function staff(User $user): Response
    {
        $colleagues = $user->branch_id
            ? User::where('branch_id', $user->branch_id)->where('id', '!=', $user->id)->count()
            : 0;

        return Inertia::render('admin/staff-dashboard', [
            'stats' => [
                'branchName' => $user->branch?->name,
                'staffLevel' => $user->staff_level,
                'colleagues' => $colleagues,
            ],
        ]);
    }
}
