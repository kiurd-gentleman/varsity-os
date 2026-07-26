<?php

use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\BranchController as AdminBranchController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\PermissionProfileController;
use App\Http\Controllers\Admin\PortalDashboardController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\AiSearchController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\AgreementController;
use App\Http\Controllers\AgreementTemplateController;
use App\Http\Controllers\AggregatorController;
use App\Http\Controllers\ApplicationController;
use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\BannerController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\CommissionController;
use App\Http\Controllers\Admin\ChatController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\CourseRankingController;
use App\Http\Controllers\FinanceController;
use App\Http\Controllers\LeadController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PayrollController;
use App\Http\Controllers\ScholarshipController;
use App\Http\Controllers\StudentDocumentController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\UniversityController;
use App\Http\Controllers\UtmLinkController;
use App\Http\Controllers\VisaApplicationController;
use Illuminate\Support\Facades\Route;

// Staff portal (admin, staff:manager, staff:associate, staff:intern) — the
// 'admin' guard/admin_users table (see config/auth.php) is the actual
// boundary now; a partner/student session can't authenticate here at all.
Route::middleware(['auth:admin', 'verified'])->group(function () {
    Route::get('dashboard', PortalDashboardController::class)->name('dashboard');

    // Empty admin shell (Phase 1) — real admin pages land in Phase 6.
    // Gated on the `settings` permission, matching the old app's
    // DEFAULT_PERMISSIONS (only the admin profile has settings:true).
    Route::middleware('can:settings')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/', AdminDashboardController::class)->name('dashboard');
        Route::get('users/export', [AdminUserController::class, 'export'])->name('users.export');
        Route::get('users', [AdminUserController::class, 'index'])->name('users.index');
        Route::post('users', [AdminUserController::class, 'store'])->name('users.store');
        // {type}/{id} rather than a single {user} — logins now live across
        // 3 tables (admin_users/partner_users/student_users), so a plain
        // route-model-bound id can't say which one on its own. PUT and
        // PATCH share one route (not two identical registrations) so
        // Wayfinder generates a single action helper instead of a
        // same-URI dictionary with a duplicate key.
        Route::match(['put', 'patch'], 'users/{type}/{id}', [AdminUserController::class, 'update'])->name('users.update');
        Route::delete('users/{type}/{id}', [AdminUserController::class, 'destroy'])->name('users.destroy');
        Route::get('branches/export', [AdminBranchController::class, 'export'])->name('branches.export');
        Route::resource('branches', AdminBranchController::class)->except(['create', 'show', 'edit']);
        Route::get('permissions', [PermissionProfileController::class, 'index'])->name('permissions.index');
        Route::patch('permissions', [PermissionProfileController::class, 'update'])->name('permissions.update');
        Route::get('audit-log', [AuditLogController::class, 'index'])->name('audit-log.index');
    });

    Route::get('reports', [ReportController::class, 'index'])->name('reports.index');

    Route::middleware('can:leads')->group(function () {
        Route::get('leads/export', [LeadController::class, 'export'])->name('leads.export');
        Route::resource('leads', LeadController::class)->except(['create', 'show', 'edit']);
        Route::post('leads/{lead}/convert', [LeadController::class, 'convert'])->name('leads.convert');
    });

    Route::middleware('can:clients')->group(function () {
        Route::get('clients/export', [ClientController::class, 'export'])->name('clients.export');
        Route::resource('clients', ClientController::class)->except(['create', 'edit']);
        Route::resource('applications', ApplicationController::class)->except(['create', 'edit']);
        Route::post('applications/{application}/visa', [VisaApplicationController::class, 'store'])->name('applications.visa.store');
        Route::patch('visa-applications/{visaApplication}', [VisaApplicationController::class, 'update'])->name('visa-applications.update');
        Route::post('visa-applications/{visaApplication}/reapply', [VisaApplicationController::class, 'reapply'])->name('visa-applications.reapply');
        Route::post('clients/{client}/documents', [StudentDocumentController::class, 'store'])->name('documents.store');
        Route::patch('documents/{studentDocument}/approve', [StudentDocumentController::class, 'approve'])->name('documents.approve');
        Route::patch('documents/{studentDocument}/reject', [StudentDocumentController::class, 'reject'])->name('documents.reject');
        Route::patch('documents/{studentDocument}/override', [StudentDocumentController::class, 'override'])->name('documents.override');
    });

    Route::middleware('can:payments')->group(function () {
        Route::get('finance', [FinanceController::class, 'index'])->name('finance.index');
        Route::get('finance/export', [FinanceController::class, 'export'])->name('finance.export');
        Route::post('clients/{client}/financial-items', [FinanceController::class, 'storeItem'])->name('finance.items.store');
        Route::post('financial-items/{financialItem}/payments', [FinanceController::class, 'storePayment'])->name('finance.payments.store');
        Route::patch('payments/{payment}/verify', [FinanceController::class, 'verifyPayment'])->name('finance.payments.verify');
        Route::patch('payments/{payment}/reject', [FinanceController::class, 'rejectPayment'])->name('finance.payments.reject');
        Route::post('financial-items/{financialItem}/refund', [FinanceController::class, 'refund'])->name('finance.refund');
    });

    Route::middleware('can:coursefinder')->group(function () {
        Route::post('clients/{client}/course-ranking/courses', [CourseRankingController::class, 'addCourse'])->name('course-ranking.add');
        Route::delete('course-ranking-items/{item}', [CourseRankingController::class, 'removeItem'])->name('course-ranking.remove');
        Route::post('clients/{client}/course-ranking/lock', [CourseRankingController::class, 'lock'])->name('course-ranking.lock');
        Route::post('clients/{client}/course-ranking/confirm', [CourseRankingController::class, 'confirm'])->name('course-ranking.confirm');
    });

    Route::middleware('can:manageSalary')->group(function () {
        Route::get('payroll', [PayrollController::class, 'index'])->name('payroll.index');
        Route::get('payroll/export', [PayrollController::class, 'export'])->name('payroll.export');
        Route::post('payroll', [PayrollController::class, 'store'])->name('payroll.store');
        Route::patch('salaries/{salary}/finalize', [PayrollController::class, 'finalize'])->name('salaries.finalize');
        Route::patch('salaries/{salary}/mark-paid', [PayrollController::class, 'markPaid'])->name('salaries.mark-paid');
    });

    Route::get('commissions', [CommissionController::class, 'index'])->name('commissions.index');
    Route::get('commissions/export', [CommissionController::class, 'export'])->name('commissions.export');
    Route::middleware('can:manageCommission')->group(function () {
        Route::patch('commissions/{commission}/approve', [CommissionController::class, 'approve'])->name('commissions.approve');
        Route::patch('commissions/{commission}/mark-paid', [CommissionController::class, 'markPaid'])->name('commissions.mark-paid');
    });

    Route::middleware('can:tasks')->group(function () {
        Route::get('tasks/export', [TaskController::class, 'export'])->name('tasks.export');
        Route::resource('tasks', TaskController::class)->except(['create', 'show', 'edit']);
    });

    Route::middleware('can:scholarships')->group(function () {
        Route::get('scholarships/export', [ScholarshipController::class, 'export'])->name('scholarships.export');
        Route::resource('scholarships', ScholarshipController::class)->except(['create', 'show', 'edit']);
    });

    Route::middleware('can:marketing')->group(function () {
        Route::get('banners/export', [BannerController::class, 'export'])->name('banners.export');
        Route::resource('banners', BannerController::class)->except(['create', 'show', 'edit']);
        Route::get('utm-links/export', [UtmLinkController::class, 'export'])->name('utm-links.export');
        Route::resource('utm-links', UtmLinkController::class)->except(['create', 'show', 'edit']);
    });

    Route::middleware('can:coursefinder')->group(function () {
        Route::get('courses/export', [CourseController::class, 'export'])->name('courses.export');
        Route::resource('courses', CourseController::class)->except(['create', 'show', 'edit']);
        Route::get('universities/export', [UniversityController::class, 'export'])->name('universities.export');
        Route::resource('universities', UniversityController::class)->except(['create', 'show', 'edit']);
    });

    Route::middleware('can:appointments')->group(function () {
        Route::get('appointments/export', [AppointmentController::class, 'export'])->name('appointments.export');
        Route::resource('appointments', AppointmentController::class)->except(['create', 'show', 'edit']);
    });

    Route::middleware('can:viewAgreements')->group(function () {
        Route::get('agreements/export', [AgreementController::class, 'export'])->name('agreements.export');
        Route::resource('agreements', AgreementController::class)->except(['create', 'show', 'edit']);
        Route::get('agreements/{agreement}/history', [AgreementController::class, 'history'])->name('agreements.history');
        Route::get('agreement-templates/export', [AgreementTemplateController::class, 'export'])->name('agreement-templates.export');
        Route::resource('agreement-templates', AgreementTemplateController::class)->except(['create', 'show', 'edit']);
    });

    Route::middleware('can:manageAggregators')->group(function () {
        Route::get('aggregators/export', [AggregatorController::class, 'export'])->name('aggregators.export');
        Route::resource('aggregators', AggregatorController::class)->except(['create', 'show', 'edit']);
    });

    Route::middleware('can:chat')->group(function () {
        Route::get('chat', [ChatController::class, 'index'])->name('chat.index');
        Route::get('chat/{thread}', [ChatController::class, 'show'])->name('chat.show');
        Route::post('chat/start/{type}/{id}', [ChatController::class, 'startWith'])->name('chat.start');
        Route::post('chat/{thread}/messages', [ChatController::class, 'store'])->name('chat.messages.store');
    });

    Route::get('notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::patch('notifications/{notification}/read', [NotificationController::class, 'markRead'])->name('notifications.read');
    Route::patch('notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');

    // Permanent, server-side AI search proxy (see Api\AiSearchController for
    // why this replaces the old app's browser-side Anthropic calls).
    Route::middleware(['throttle:ai', 'can:coursefinder'])->group(function () {
        Route::post('api/ai/course-search', [AiSearchController::class, 'courseSearch'])->name('ai.course-search');
        Route::post('api/ai/scholarship-search', [AiSearchController::class, 'scholarshipSearch'])->name('ai.scholarship-search');
    });
});
