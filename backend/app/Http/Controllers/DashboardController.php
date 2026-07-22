<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Server-side dispatch: one route, one controller, a different Inertia
 * component per role — the same split the old app did client-side in
 * App.jsx (isStudent/isPartner/isAggregator/else), just resolved on the
 * server now so each dashboard's data-fetching (and its authorization)
 * lives where it belongs.
 */
class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        return match ($user->role) {
            'admin' => $this->admin(),
            'staff' => $this->staff($user),
            'partner' => $this->partner($user),
            'aggregator' => $this->aggregator($user),
            'student' => $this->student($user),
        };
    }

    private function admin(): Response
    {
        $usersByRole = User::query()
            ->selectRaw('role, staff_level, count(*) as total')
            ->groupBy('role', 'staff_level')
            ->get();

        return Inertia::render('dashboard/admin', [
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

        return Inertia::render('dashboard/staff', [
            'stats' => [
                'branchName' => $user->branch?->name,
                'staffLevel' => $user->staff_level,
                'colleagues' => $colleagues,
            ],
        ]);
    }

    private function partner(User $user): Response
    {
        return Inertia::render('dashboard/partner', [
            'referralLink' => url('/?ref='.$user->id),
        ]);
    }

    private function aggregator(User $user): Response
    {
        return Inertia::render('dashboard/aggregator');
    }

    private function student(User $user): Response
    {
        return Inertia::render('dashboard/student', [
            'profile' => [
                'name' => $user->name,
                'email' => $user->email,
                'branchName' => $user->branch?->name,
            ],
        ]);
    }
}
