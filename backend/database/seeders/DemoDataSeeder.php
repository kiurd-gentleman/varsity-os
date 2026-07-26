<?php

namespace Database\Seeders;

use App\Models\Admin\User as AdminUser;
use App\Models\Agreement;
use App\Models\AgreementTemplate;
use App\Models\Aggregator;
use App\Models\Appointment;
use App\Models\Application;
use App\Models\Banner;
use App\Models\Branch;
use App\Models\Client;
use App\Models\CommunicationThread;
use App\Models\Course;
use App\Models\Lead;
use App\Models\Message;
use App\Models\Partner\User as PartnerUser;
use App\Models\Scholarship;
use App\Models\Student\User as StudentUser;
use App\Models\StudentDocument;
use App\Models\Task;
use App\Models\TaskStatusHistory;
use App\Models\University;
use App\Models\UniversityAggregator;
use App\Models\UtmLink;
use App\Models\VisaApplication;
use App\Services\CommissionService;
use App\Services\CourseRankingService;
use App\Services\DocumentService;
use App\Services\FinanceService;
use App\Services\PayrollService;
use App\Services\VersionControlService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Bulk demo data (>=50 rows per business table) routed through the same
 * services the app uses at runtime — FinanceService, PayrollService,
 * CourseRankingService, VersionControlService, CommissionService,
 * DocumentService — rather than raw inserts, so derived tables (ledger,
 * invoices, deductions, document_versions, application_aggregator_history,
 * activity_log) populate the way real usage produces them. Local/demo only.
 */
class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $finance = app(FinanceService::class);
        $payroll = app(PayrollService::class);
        $rankings = app(CourseRankingService::class);
        $versionControl = app(VersionControlService::class);
        $commissions = app(CommissionService::class);
        $documents = app(DocumentService::class);

        Branch::factory()->count(54)->create();
        $branches = Branch::all();

        $staffLevels = ['intern', 'associate', 'manager'];
        for ($i = 0; $i < 55; $i++) {
            AdminUser::factory()->create([
                'role' => 'staff',
                'staff_level' => $staffLevels[$i % 3],
                'branch_id' => $branches->random()->id,
            ]);
        }
        for ($i = 0; $i < 10; $i++) {
            PartnerUser::factory()->create(['role' => 'partner']);
        }
        for ($i = 0; $i < 10; $i++) {
            PartnerUser::factory()->create(['role' => 'aggregator']);
        }
        for ($i = 0; $i < 15; $i++) {
            StudentUser::factory()->create();
        }
        for ($i = 0; $i < 5; $i++) {
            AdminUser::factory()->create(['role' => 'admin', 'staff_level' => null, 'branch_id' => null]);
        }

        // "Any of the 3 portal users" collections, tagged with getMorphClass()
        // so cross-table relations (agreements, chat, notifications below)
        // can set the right *_type alongside the id.
        $adminUsers = AdminUser::all();
        $allUsers = $adminUsers->concat(PartnerUser::all())->concat(StudentUser::all())->values();
        $staffUsers = $adminUsers->where('role', 'staff')->values();
        $partnerUsers = PartnerUser::where('role', 'partner')->get();
        $adminUser = $adminUsers->firstWhere('role', 'admin');

        $universities = University::factory()->count(55)->create();
        $courses = collect();
        foreach ($universities as $university) {
            $courses = $courses->merge(
                Course::factory()->count(random_int(2, 4))->create(['university_id' => $university->id])
            );
        }

        Scholarship::factory()->count(55)->create();
        Banner::factory()->count(55)->create(['branch_id' => fn () => $branches->random()->id]);
        UtmLink::factory()->count(55)->create(['branch_id' => fn () => $branches->random()->id]);
        $templates = AgreementTemplate::factory()->count(55)->create();
        $aggregators = Aggregator::factory()->count(55)->create(['branch_id' => fn () => $branches->random()->id]);

        foreach ($universities as $university) {
            UniversityAggregator::create([
                'university_id' => $university->id,
                'aggregator_id' => $aggregators->random()->id,
            ]);
        }

        $leads = collect();
        for ($i = 0; $i < 60; $i++) {
            $leads->push(Lead::factory()->create([
                'branch_id' => $branches->random()->id,
                'assigned_to' => $staffUsers->isNotEmpty() ? $staffUsers->random()->id : null,
                'created_by' => $staffUsers->isNotEmpty() ? $staffUsers->random()->id : null,
            ]));
        }

        $clients = collect();
        for ($i = 0; $i < 60; $i++) {
            $clients->push(Client::factory()->create([
                'lead_id' => $i < 30 ? $leads->get($i)?->id : null,
                'branch_id' => $branches->random()->id,
                'assigned_to' => $staffUsers->isNotEmpty() ? $staffUsers->random()->id : null,
                'created_by' => $staffUsers->isNotEmpty() ? $staffUsers->random()->id : null,
            ]));
        }

        for ($i = 0; $i < 60; $i++) {
            Appointment::factory()->create([
                'lead_id' => $leads->random()->id,
                'staff_id' => $staffUsers->isNotEmpty() ? $staffUsers->random()->id : null,
                'branch_id' => $branches->random()->id,
            ]);
        }

        for ($i = 0; $i < 60; $i++) {
            $assignee = $staffUsers->isNotEmpty() ? $staffUsers->random() : null;
            $task = Task::factory()->create([
                'assignee_id' => $assignee?->id,
                'branch_id' => $branches->random()->id,
                'created_by' => $assignee?->id,
            ]);
            TaskStatusHistory::create([
                'task_id' => $task->id,
                'from_status' => null,
                'to_status' => $task->status,
                'changed_by' => $assignee?->id,
            ]);
        }

        for ($i = 0; $i < 60; $i++) {
            $template = $templates->random();
            // subject_user_id is polymorphic — Employee/Agent categories get
            // a real staff/partner account; everything else stays free-text
            // via subject_name only (see the Agreement migration comment).
            $subject = in_array($template->category, ['Employee'], true) && $staffUsers->isNotEmpty()
                ? $staffUsers->random()
                : (in_array($template->category, ['Agent', 'Partner'], true) && $partnerUsers->isNotEmpty() ? $partnerUsers->random() : null);

            $agreement = Agreement::factory()->create([
                'template_id' => $template->id,
                'category' => $template->category,
                'type' => $template->type,
                'subject_user_id' => $subject?->id,
                'subject_type' => $subject?->getMorphClass(),
                'branch_id' => $branches->random()->id,
                'created_by' => $adminUser?->id,
            ]);
            $versionControl->saveVersion('agreement', $agreement->id, ['filled_body' => $agreement->filled_body], $adminUser ?? $staffUsers->first(), 'Initial version');
        }

        $applications = collect();
        foreach ($clients as $index => $client) {
            $ranking = $rankings->getOrCreate($client);
            foreach ($courses->random(min(random_int(2, 3), $courses->count())) as $course) {
                $rankings->addCourse($ranking, $course);
            }

            if ($index < 55) {
                $rankings->lock($ranking);
                $applications = $applications->merge($rankings->confirm($ranking));
            }
        }

        $applications->each(fn (Application $application) => $application->update([
            'status' => fake()->randomElement(Application::STATUSES),
        ]));

        $applications->take(55)->each(fn (Application $application) => VisaApplication::factory()->create([
            'application_id' => $application->id,
        ]));

        $documentsByClient = [];
        for ($i = 0; $i < 60; $i++) {
            $client = $clients->random();
            $doc = StudentDocument::factory()->create([
                'client_id' => $client->id,
                'verified_by' => $staffUsers->isNotEmpty() ? $staffUsers->random()->id : null,
            ]);
            $documentsByClient[$client->id][] = $doc;
        }

        $applicationsByClient = $applications->groupBy('client_id');
        $overrideCount = 0;
        foreach ($documentsByClient as $clientId => $docs) {
            if ($overrideCount >= 55) {
                break;
            }
            $clientApplications = $applicationsByClient->get($clientId);
            if (! $clientApplications || $clientApplications->isEmpty()) {
                continue;
            }
            foreach ($docs as $doc) {
                if ($overrideCount >= 55) {
                    break;
                }
                $documents->setOverride(
                    $doc,
                    $clientApplications->first()->id,
                    fake()->randomElement(['pending', 'approved', 'rejected']),
                    $adminUser ?? $staffUsers->first(),
                    'Seeded override',
                );
                $overrideCount++;
            }
        }

        foreach ($clients as $client) {
            $creator = $staffUsers->isNotEmpty() ? $staffUsers->random() : ($adminUser ?? $adminUsers->first());
            $item = $finance->createItem($client, [
                'fee_type' => fake()->randomElement(['registration', 'consultancy', 'application', 'service', 'other']),
                'amount' => fake()->randomFloat(2, 5000, 150000),
                'discount' => 0,
                'currency' => 'BDT',
            ], $creator);

            $payment = $finance->recordPayment($item, [
                'amount' => $item->amount,
                'method' => fake()->randomElement(['cash', 'bank', 'mobile', 'card']),
                'note' => 'Seeded payment',
            ], $creator);

            if (fake()->boolean(85)) {
                $finance->verifyPayment($payment, $adminUser ?? $creator);
            }
        }

        foreach ($staffUsers as $employee) {
            $payroll->generate($employee, \Illuminate\Support\Carbon::now(), [
                'basic' => fake()->randomFloat(2, 20000, 120000),
                'late_minutes' => fake()->boolean(70) ? fake()->numberBetween(0, 90) : 0,
                'leave_without_notice_days' => fake()->boolean(30) ? fake()->numberBetween(1, 3) : 0,
                'target_achieved' => fake()->boolean(40),
                'extra_bonus' => fake()->boolean(20) ? fake()->randomFloat(2, 500, 3000) : 0,
                'extra_deduction' => fake()->boolean(15) ? fake()->randomFloat(2, 200, 1500) : 0,
            ], $adminUser ?? $employee);
        }

        foreach ($clients->take(20) as $client) {
            $commissions->visaCommission(
                $client,
                fake()->randomElement(['UK', 'USA', 'Canada', 'Australia', 'Germany', 'Korea', 'Other']),
                fake()->randomFloat(2, 50000, 500000),
                $adminUser ?? $adminUsers->first(),
            );
        }
        foreach ($clients->skip(20)->take(15) as $client) {
            $commissions->referralStage($client, $partnerUsers->random(), fake()->randomElement([1, 2]), $adminUser ?? $adminUsers->first());
        }
        foreach ($clients->skip(35)->take(15) as $client) {
            $commissions->partnerMilestone($client, $partnerUsers->random(), fake()->randomElement(['file_open', 'visa_approved']), $adminUser ?? $adminUsers->first());
        }
        foreach ($aggregators->take(15) as $aggregator) {
            $commissions->aggregatorRelease($aggregator, fake()->randomFloat(2, 20000, 200000), 'BDT', fake()->randomFloat(1, 5, 15), 1.0, $adminUser ?? $adminUsers->first());
        }

        $threadCount = 0;
        $attempts = 0;
        while ($threadCount < 55 && $attempts < 300) {
            $attempts++;
            [$a, $b] = $allUsers->random(2)->values();
            $before = CommunicationThread::count();
            $thread = CommunicationThread::betweenUsers($a, $b);
            if (CommunicationThread::count() > $before) {
                $threadCount++;
            }
            $sender = fake()->randomElement([$a, $b]);
            Message::factory()->count(random_int(2, 5))->create([
                'communication_thread_id' => $thread->id,
                'sender_id' => $sender->id,
                'sender_type' => $sender->getMorphClass(),
            ]);
        }

        $notificationRows = [];
        for ($i = 0; $i < 55; $i++) {
            $user = $allUsers->random();
            $notificationRows[] = [
                'id' => (string) Str::uuid(),
                'type' => 'App\\Notifications\\GeneralNotification',
                'notifiable_type' => $user->getMorphClass(),
                'notifiable_id' => $user->id,
                'data' => json_encode(['title' => fake()->sentence(4), 'body' => fake()->sentence()]),
                'read_at' => fake()->boolean(50) ? now() : null,
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }
        DB::table('notifications')->insert($notificationRows);
    }
}
