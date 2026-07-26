<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Portal Domains
    |--------------------------------------------------------------------------
    |
    | Each portal (see EnsurePortalAccess for the role families allowed into
    | each one) is served on its own subdomain rather than sharing one host.
    | This keeps session cookies host-scoped — a cookie set on the admin
    | portal is never sent to the students or partners portal by the browser
    | — and lets each portal's routes/controllers stay narrow to what that
    | audience should ever see.
    |
    */

    'admin' => env('ADMIN_DOMAIN', 'admin.localhost'),
    'partners' => env('PARTNERS_DOMAIN', 'partners.localhost'),
    'students' => env('STUDENTS_DOMAIN', 'students.localhost'),

];
