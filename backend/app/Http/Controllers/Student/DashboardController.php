<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Student self-service portal dashboard — the only role this portal
 * serves, so no match() dispatch is needed.
 */
class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('student/dashboard', [
            'profile' => [
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }
}
