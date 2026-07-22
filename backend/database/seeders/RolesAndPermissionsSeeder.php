<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\PermissionProfile;
use App\Support\PermissionRegistry;
use Illuminate\Database\Seeder;

/**
 * Ports the old app's DEFAULT_PERMISSIONS matrix (src/lib/datamodel.js) 1:1 into
 * the database. The 7 old top-level roles collapse to 7 enforcement *profiles*
 * (not 5 users.role values) so no permission granularity is lost:
 *   admin, branch_manager -> staff:manager, team_member -> staff:associate,
 *   intern -> staff:intern, partner, aggregator, student.
 */
class RolesAndPermissionsSeeder extends Seeder
{
    /** @var array<string, array{0: string, 1: string}> permission key => [label, category] */
    private const PERMISSIONS = [
        'dashboard' => ['View Dashboard', 'Core'],
        'leads' => ['Manage Leads', 'CRM'],
        'clients' => ['Manage Clients', 'CRM'],
        'tasks' => ['Manage Tasks', 'CRM'],
        'team' => ['Manage Team', 'HR'],
        'branches' => ['Manage Branches', 'Operations'],
        'scholarships' => ['Manage Scholarships', 'CRM'],
        'marketing' => ['Manage Marketing', 'Marketing'],
        'coursefinder' => ['Use Course Finder', 'CRM'],
        'appointments' => ['Manage Appointments', 'CRM'],
        'payments' => ['Manage Payments', 'Finance'],
        'accounts' => ['Manage Accounts', 'Finance'],
        'chat' => ['Use Chat', 'Communication'],
        'blog' => ['Manage Blog', 'Content'],
        'settings' => ['Manage Settings', 'Admin'],
        'seeAllBranches' => ['See All Branches', 'Admin'],
        'manageSalary' => ['Manage Salary', 'HR'],
        'manageCommission' => ['Manage Commission', 'Finance'],
        'approveDocuments' => ['Approve Documents', 'CRM'],
        'manageRoles' => ['Manage Roles & Permissions', 'Admin'],
        'viewAgreements' => ['View Agreements', 'CRM'],
        'manageAggregators' => ['Manage Aggregators', 'Partnerships'],
        'viewCommissionSheet' => ['View Commission Sheet', 'Finance'],
        'seeReferralStatus' => ['See Referral Status', 'Partnerships'],
    ];

    /** @var array<string, array{0: string, 1: array<string, bool>}> profile key => [label, permissions] */
    private const PROFILES = [
        'admin' => ['Admin', [
            'dashboard' => true, 'leads' => true, 'clients' => true, 'tasks' => true, 'team' => true, 'branches' => true,
            'scholarships' => true, 'marketing' => true, 'coursefinder' => true, 'appointments' => true,
            'payments' => true, 'accounts' => true, 'chat' => true, 'blog' => true, 'settings' => true,
            'seeAllBranches' => true, 'manageSalary' => true, 'manageCommission' => true,
            'approveDocuments' => true, 'manageRoles' => true, 'viewAgreements' => true,
            'manageAggregators' => true, 'viewCommissionSheet' => true,
        ]],
        'staff:manager' => ['Staff — Manager (absorbs Branch Manager)', [
            'dashboard' => true, 'leads' => true, 'clients' => true, 'tasks' => true, 'team' => true, 'branches' => true,
            'scholarships' => true, 'marketing' => true, 'coursefinder' => true, 'appointments' => true,
            'payments' => true, 'accounts' => true, 'chat' => true, 'blog' => false, 'settings' => false,
            'seeAllBranches' => false, 'manageSalary' => true, 'manageCommission' => false,
            'approveDocuments' => true, 'manageRoles' => false, 'viewAgreements' => true,
            'manageAggregators' => true, 'viewCommissionSheet' => true,
        ]],
        'staff:associate' => ['Staff — Associate (absorbs Team Member)', [
            'dashboard' => true, 'leads' => true, 'clients' => true, 'tasks' => true, 'team' => false, 'branches' => false,
            'scholarships' => true, 'marketing' => false, 'coursefinder' => true, 'appointments' => true,
            'payments' => false, 'accounts' => true, 'chat' => true, 'blog' => false, 'settings' => false,
            'seeAllBranches' => false, 'manageSalary' => false, 'manageCommission' => false,
            'approveDocuments' => true, 'manageRoles' => false, 'viewAgreements' => true,
        ]],
        'staff:intern' => ['Staff — Intern', [
            'dashboard' => true, 'leads' => true, 'clients' => true, 'tasks' => true, 'team' => false, 'branches' => false,
            'scholarships' => true, 'marketing' => false, 'coursefinder' => true, 'appointments' => true,
            'payments' => false, 'accounts' => false, 'chat' => true, 'blog' => false, 'settings' => false,
            'seeAllBranches' => false, 'manageSalary' => false, 'manageCommission' => false,
            'approveDocuments' => false, 'manageRoles' => false, 'viewAgreements' => true,
        ]],
        'partner' => ['Partner', [
            'dashboard' => true, 'leads' => true, 'clients' => false, 'tasks' => false, 'team' => false, 'branches' => false,
            'scholarships' => true, 'marketing' => false, 'coursefinder' => true, 'appointments' => false,
            'payments' => false, 'accounts' => false, 'chat' => true, 'blog' => false, 'settings' => false,
            'seeAllBranches' => false, 'manageSalary' => false, 'manageCommission' => false,
            'approveDocuments' => false, 'manageRoles' => false, 'viewAgreements' => true, 'seeReferralStatus' => true,
        ]],
        'aggregator' => ['Aggregator', [
            'dashboard' => true, 'leads' => false, 'clients' => true, 'tasks' => false, 'team' => false, 'branches' => false,
            'scholarships' => false, 'marketing' => false, 'coursefinder' => false, 'appointments' => false,
            'payments' => false, 'accounts' => false, 'chat' => false, 'blog' => false, 'settings' => false,
            'seeAllBranches' => false, 'manageSalary' => false, 'manageCommission' => false,
            'approveDocuments' => false, 'manageRoles' => false, 'viewAgreements' => true,
        ]],
        'student' => ['Student', [
            'dashboard' => true, 'leads' => false, 'clients' => true, 'tasks' => false, 'team' => false, 'branches' => false,
            'scholarships' => true, 'marketing' => false, 'coursefinder' => true, 'appointments' => true,
            'payments' => true, 'accounts' => false, 'chat' => true, 'blog' => false, 'settings' => false,
            'seeAllBranches' => false, 'manageSalary' => false, 'manageCommission' => false,
            'approveDocuments' => false, 'manageRoles' => false, 'viewAgreements' => true,
        ]],
    ];

    public function run(): void
    {
        $permissions = collect(self::PERMISSIONS)->map(
            fn (array $meta, string $key) => Permission::updateOrCreate(
                ['key' => $key],
                ['label' => $meta[0], 'category' => $meta[1]],
            )
        );

        foreach (self::PROFILES as $profileKey => [$label, $grants]) {
            $profile = PermissionProfile::updateOrCreate(
                ['key' => $profileKey],
                ['label' => $label],
            );

            $sync = [];
            foreach ($permissions as $permKey => $permission) {
                $sync[$permission->id] = ['allowed' => $grants[$permKey] ?? false];
            }
            $profile->permissions()->sync($sync);
        }

        app(PermissionRegistry::class)->flush();
    }
}
