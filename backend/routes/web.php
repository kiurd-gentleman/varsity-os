<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

// Bare host (no subdomain — e.g. http://127.0.0.1:8000), local dev only:
// send straight to the student portal rather than falling through to
// Fortify's domain-less admin login, which is what would otherwise catch
// any host that isn't one of the 3 known portal domains.
Route::domain('127.0.0.1')->get('login', function (Request $request) {
    return redirect()->to(sprintf(
        '%s://%s:%s/login',
        $request->getScheme(),
        config('portals.students'),
        $request->getPort(),
    ));
})->name('bare-ip.login-redirect');

// Shared across all three portals — no domain constraint, same as Fortify's
// own login/logout routes — since editing your own profile/password isn't
// portal-specific business data.
require __DIR__.'/settings.php';

// Each portal lives on its own subdomain (see config/portals.php) so
// session cookies stay host-scoped and one role family can never reach
// another portal's routes, even with a valid, authenticated session.
Route::domain(config('portals.admin'))->group(function () {
    require __DIR__.'/portals/admin.php';
});

Route::domain(config('portals.partners'))->group(function () {
    require __DIR__.'/portals/partners.php';
});

Route::domain(config('portals.students'))->group(function () {
    require __DIR__.'/portals/students.php';
});
