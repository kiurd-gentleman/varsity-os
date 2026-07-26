<?php

use App\Http\Controllers\Partner\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Partner\Auth\NewPasswordController;
use App\Http\Controllers\Partner\Auth\PasswordResetLinkController;
use App\Http\Controllers\Partner\ChatController;
use App\Http\Controllers\Partner\DashboardController;
use Illuminate\Support\Facades\Route;

// Partner/Aggregator portal (partner, aggregator profiles) — guard: partner,
// table: partner_users. Plain session auth (see the Auth\* controllers),
// not Fortify — no 2FA/passkeys for this portal yet.
Route::middleware('guest:partner')->group(function () {
    Route::get('login', [AuthenticatedSessionController::class, 'create'])->name('partner.login');
    Route::post('login', [AuthenticatedSessionController::class, 'store'])->name('partner.login.store');

    Route::get('forgot-password', [PasswordResetLinkController::class, 'create'])->name('partner.password.request');
    Route::post('forgot-password', [PasswordResetLinkController::class, 'store'])->name('partner.password.email');
    Route::get('reset-password/{token}', [NewPasswordController::class, 'create'])->name('partner.password.reset');
    Route::post('reset-password', [NewPasswordController::class, 'store'])->name('partner.password.update');
});

Route::post('logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth:partner')
    ->name('partner.logout');

Route::middleware(['auth:partner'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('partner.dashboard');

    // aggregator role has chat=false in RolesAndPermissionsSeeder — same
    // guard/table as partner, so the permission gate (not the guard) is
    // what actually excludes them here.
    Route::middleware('can:chat')->group(function () {
        Route::get('chat', [ChatController::class, 'index'])->name('partner.chat.index');
        Route::get('chat/{thread}', [ChatController::class, 'show'])->name('partner.chat.show');
        Route::post('chat/start/{type}/{id}', [ChatController::class, 'startWith'])->name('partner.chat.start');
        Route::post('chat/{thread}/messages', [ChatController::class, 'store'])->name('partner.chat.messages.store');
    });
});
