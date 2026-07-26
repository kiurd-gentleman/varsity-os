<?php

namespace App\Http\Controllers\Partner;

use App\Http\Controllers\Controller;
use App\Models\Partner\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Partner/aggregator portal dashboard. Partner and aggregator each get
 * their own view — neither has access to admin/staff or student routes.
 */
class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        return match ($user->role) {
            'partner' => $this->partner($user),
            'aggregator' => $this->aggregator(),
        };
    }

    private function partner(User $user): Response
    {
        return Inertia::render('partner/dashboard', [
            'referralLink' => url('/?ref='.$user->id),
        ]);
    }

    private function aggregator(): Response
    {
        return Inertia::render('partner/aggregator-dashboard');
    }
}
