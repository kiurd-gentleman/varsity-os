<?php

use App\Models\Admin\User as AdminUser;
use App\Models\Partner\User as PartnerUser;
use App\Models\Student\User as StudentUser;

return [

    /*
    |--------------------------------------------------------------------------
    | Authentication Defaults
    |--------------------------------------------------------------------------
    |
    | "admin" is the default guard — every route that doesn't sit inside a
    | partner/student domain group resolves against it. See
    | EnsureCorrectGuard (bootstrap/app.php) for how each portal's domain
    | swaps Auth::shouldUse() to its own guard early in the request.
    |
    */

    'defaults' => [
        'guard' => env('AUTH_GUARD', 'admin'),
        'passwords' => env('AUTH_PASSWORD_BROKER', 'admin_users'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Authentication Guards
    |--------------------------------------------------------------------------
    |
    | One guard per portal — admin (staff/admin), partner (partner/aggregator),
    | student. Each has its own session and its own Eloquent provider/table,
    | so a login on one portal is structurally incapable of authenticating
    | against another.
    |
    */

    'guards' => [
        'admin' => [
            'driver' => 'session',
            'provider' => 'admin_users',
        ],
        'partner' => [
            'driver' => 'session',
            'provider' => 'partner_users',
        ],
        'student' => [
            'driver' => 'session',
            'provider' => 'student_users',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | User Providers
    |--------------------------------------------------------------------------
    */

    'providers' => [
        'admin_users' => [
            'driver' => 'eloquent',
            'model' => env('AUTH_MODEL', AdminUser::class),
        ],
        'partner_users' => [
            'driver' => 'eloquent',
            'model' => PartnerUser::class,
        ],
        'student_users' => [
            'driver' => 'eloquent',
            'model' => StudentUser::class,
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Resetting Passwords
    |--------------------------------------------------------------------------
    |
    | Separate token tables per portal (rather than sharing one keyed only by
    | email) — see the 2026_07_26_210200 migration.
    |
    */

    'passwords' => [
        'admin_users' => [
            'provider' => 'admin_users',
            'table' => env('AUTH_PASSWORD_RESET_TOKEN_TABLE', 'password_reset_tokens'),
            'expire' => 60,
            'throttle' => 60,
        ],
        'partner_users' => [
            'provider' => 'partner_users',
            'table' => 'partner_password_reset_tokens',
            'expire' => 60,
            'throttle' => 60,
        ],
        'student_users' => [
            'provider' => 'student_users',
            'table' => 'student_password_reset_tokens',
            'expire' => 60,
            'throttle' => 60,
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Password Confirmation Timeout
    |--------------------------------------------------------------------------
    */

    'password_timeout' => env('AUTH_PASSWORD_TIMEOUT', 10800),

];
