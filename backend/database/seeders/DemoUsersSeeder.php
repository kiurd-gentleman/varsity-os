<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * One test account per permission profile, for Phase 1 end-to-end verification
 * (log in as each role, confirm permission-gated nav + middleware 403s).
 * Local/demo only — do not seed this in production.
 */
class DemoUsersSeeder extends Seeder
{
    public function run(): void
    {
        $hq = Branch::where('code', 'HQ')->first();

        $accounts = [
            ['name' => 'Demo Admin', 'email' => 'admin@varsityos.test', 'role' => 'admin', 'staff_level' => null, 'branch_id' => null],
            ['name' => 'Demo Branch Manager', 'email' => 'manager@varsityos.test', 'role' => 'staff', 'staff_level' => 'manager', 'branch_id' => $hq?->id],
            ['name' => 'Demo Associate', 'email' => 'associate@varsityos.test', 'role' => 'staff', 'staff_level' => 'associate', 'branch_id' => $hq?->id],
            ['name' => 'Demo Intern', 'email' => 'intern@varsityos.test', 'role' => 'staff', 'staff_level' => 'intern', 'branch_id' => $hq?->id],
            ['name' => 'Demo Partner', 'email' => 'partner@varsityos.test', 'role' => 'partner', 'staff_level' => null, 'branch_id' => null],
            ['name' => 'Demo Aggregator', 'email' => 'aggregator@varsityos.test', 'role' => 'aggregator', 'staff_level' => null, 'branch_id' => null],
            ['name' => 'Demo Student', 'email' => 'student@varsityos.test', 'role' => 'student', 'staff_level' => null, 'branch_id' => null],
        ];

        foreach ($accounts as $account) {
            User::updateOrCreate(
                ['email' => $account['email']],
                [
                    ...$account,
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                    'active' => true,
                ],
            );
        }
    }
}
