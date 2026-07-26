<?php

namespace App\Http\Controllers\Partner\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Deliberately not Fortify — the admin portal keeps Fortify (2FA, passkeys,
 * registration); partner/student get plain session login only for now.
 * See config/auth.php for the 'partner' guard/provider this authenticates
 * against.
 */
class AuthenticatedSessionController extends Controller
{
    public function create(Request $request): Response
    {
        return Inertia::render('partner/auth/login', [
            'status' => $request->session()->get('status'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        // Postgres compares strings case-sensitively; Fortify normalizes via
        // its own lowercase_usernames config, this guard needs the same.
        $credentials['email'] = mb_strtolower($credentials['email']);

        if (! Auth::guard('partner')->attempt($credentials, $request->boolean('remember'))) {
            throw ValidationException::withMessages([
                'email' => __('These credentials do not match our records.'),
            ]);
        }

        $request->session()->regenerate();

        return redirect()->intended(route('partner.dashboard'));
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('partner')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('partner.login');
    }
}
