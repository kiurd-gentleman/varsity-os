<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Makes Auth::user()/$request->user()/Gate checks resolve against the right
 * guard transparently everywhere else in the app (LogsActivity, every
 * controller, HandleInertiaRequests), based purely on which portal domain
 * this request came in on. Runs globally, before routing/auth, so even
 * guest routes (login, password reset) act on the correct guard.
 */
class SetPortalGuard
{
    /** config('portals') key => auth guard name. */
    private const GUARDS = [
        'admin' => 'admin',
        'partners' => 'partner',
        'students' => 'student',
    ];

    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $portalKey = collect(config('portals'))->search($request->getHost());

        if ($portalKey !== false && isset(self::GUARDS[$portalKey])) {
            Auth::shouldUse(self::GUARDS[$portalKey]);
        }

        return $next($request);
    }
}
