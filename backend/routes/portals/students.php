<?php

use App\Http\Controllers\Student\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Student\Auth\NewPasswordController;
use App\Http\Controllers\Student\Auth\PasswordResetLinkController;
use App\Http\Controllers\Student\ChatController;
use App\Http\Controllers\Student\DashboardController;
use Illuminate\Support\Facades\Route;

// Student self-service portal (student profile only) — guard: student,
// table: student_users. Plain session auth (see the Auth\* controllers),
// not Fortify — no 2FA/passkeys for this portal yet. Everything past the
// dashboard (documents, payments, appointments, chat) lands in a later PR.
Route::middleware('guest:student')->group(function () {
    Route::get('login', [AuthenticatedSessionController::class, 'create'])->name('student.login');
    Route::post('login', [AuthenticatedSessionController::class, 'store'])->name('student.login.store');

    Route::get('forgot-password', [PasswordResetLinkController::class, 'create'])->name('student.password.request');
    Route::post('forgot-password', [PasswordResetLinkController::class, 'store'])->name('student.password.email');
    Route::get('reset-password/{token}', [NewPasswordController::class, 'create'])->name('student.password.reset');
    Route::post('reset-password', [NewPasswordController::class, 'store'])->name('student.password.update');
});

Route::post('logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth:student')
    ->name('student.logout');

Route::middleware(['auth:student'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('student.dashboard');

    Route::middleware('can:chat')->group(function () {
        Route::get('chat', [ChatController::class, 'index'])->name('student.chat.index');
        Route::get('chat/{thread}', [ChatController::class, 'show'])->name('student.chat.show');
        Route::post('chat/start/{type}/{id}', [ChatController::class, 'startWith'])->name('student.chat.start');
        Route::post('chat/{thread}/messages', [ChatController::class, 'store'])->name('student.chat.messages.store');
    });
});
