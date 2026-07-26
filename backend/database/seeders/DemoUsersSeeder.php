<?php

namespace Database\Seeders;

use App\Models\Admin\User as AdminUser;
use App\Models\Branch;
use App\Models\Partner\User as PartnerUser;
use App\Models\Student\User as StudentUser;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * One test account per permission profile, for Phase 1 end-to-end verification
 * (log in as each role, confirm permission-gated nav + middleware 403s).
 * Local/demo only — do not seed this in production. Accounts now split
 * across admin_users/partner_users/student_users (see the 2026_07_26_210000
 * migration) instead of one users table.
 */
class DemoUsersSeeder extends Seeder
{
    public function run(): void
    {
        $hq = Branch::where('code', 'HQ')->first();
        $password = Hash::make('password');

        $admins = [
            ['name' => 'Demo Admin', 'email' => 'admin@varsityos.test', 'role' => 'admin', 'staff_level' => null, 'branch_id' => null],
            ['name' => 'Demo Branch Manager', 'email' => 'manager@varsityos.test', 'role' => 'staff', 'staff_level' => 'manager', 'branch_id' => $hq?->id],
            ['name' => 'Demo Associate', 'email' => 'associate@varsityos.test', 'role' => 'staff', 'staff_level' => 'associate', 'branch_id' => $hq?->id],
            ['name' => 'Demo Intern', 'email' => 'intern@varsityos.test', 'role' => 'staff', 'staff_level' => 'intern', 'branch_id' => $hq?->id],
        ];

        foreach ($admins as $account) {
            AdminUser::updateOrCreate(
                ['email' => $account['email']],
                [...$account, 'password' => $password, 'email_verified_at' => now(), 'active' => true],
            );
        }

        $partners = [
            ['name' => 'Demo Partner', 'email' => 'partner@varsityos.test', 'role' => 'partner'],
            ['name' => 'Demo Aggregator', 'email' => 'aggregator@varsityos.test', 'role' => 'aggregator'],
        ];

        foreach ($partners as $account) {
            PartnerUser::updateOrCreate(
                ['email' => $account['email']],
                [...$account, 'password' => $password, 'active' => true],
            );
        }

        StudentUser::updateOrCreate(
            ['email' => 'student@varsityos.test'],
            ['name' => 'Demo Student', 'password' => $password, 'active' => true],
        );
    }
}
