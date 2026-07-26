<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Splits the single `users` table (role: admin/staff/partner/aggregator/student)
 * into three portal-owned tables. Admin+staff stay together (renamed table,
 * same columns, same PKs — every existing FK to `users` keeps working
 * unchanged). Partner+aggregator and student rows are copied out into their
 * own tables *preserving their original id*, so the follow-up migration
 * (converting the handful of cross-portal FKs to polymorphic columns) can
 * resolve "which table did this id end up in" without any remapping.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::rename('users', 'admin_users');

        Schema::create('partner_users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('phone')->nullable();
            $table->string('password');
            $table->rememberToken();
            $table->enum('role', ['partner', 'aggregator']);
            $table->foreignId('aggregator_id')->nullable()->constrained('aggregators')->nullOnDelete();
            $table->boolean('active')->default(true);
            $table->softDeletes();
            $table->timestamps();

            $table->index('role');
        });

        Schema::create('student_users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('phone')->nullable();
            $table->string('password');
            $table->rememberToken();
            $table->boolean('active')->default(true);
            $table->softDeletes();
            $table->timestamps();
        });

        DB::statement(<<<'SQL'
            INSERT INTO partner_users (id, name, email, phone, password, remember_token, role, aggregator_id, active, deleted_at, created_at, updated_at)
            SELECT id, name, email, phone, password, remember_token, role, aggregator_id, active, deleted_at, created_at, updated_at
            FROM admin_users WHERE role IN ('partner', 'aggregator')
        SQL);

        DB::statement(<<<'SQL'
            INSERT INTO student_users (id, name, email, phone, password, remember_token, active, deleted_at, created_at, updated_at)
            SELECT id, name, email, phone, password, remember_token, active, deleted_at, created_at, updated_at
            FROM admin_users WHERE role = 'student'
        SQL);

        DB::table('admin_users')->whereIn('role', ['partner', 'aggregator', 'student'])->delete();

        Schema::table('admin_users', function (Blueprint $table) {
            // Postgres doesn't rename the constraint itself on a table
            // rename — it's still named after the original `users` table.
            $table->dropForeign('users_aggregator_id_foreign');
            $table->dropColumn('aggregator_id');
        });

        // Explicit-id inserts don't advance Postgres's identity sequence —
        // without this, the next INSERT ... (no id) on either table could
        // collide with an id we just copied in from admin_users.
        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement("SELECT setval('partner_users_id_seq', COALESCE((SELECT MAX(id) FROM partner_users), 1))");
            DB::statement("SELECT setval('student_users_id_seq', COALESCE((SELECT MAX(id) FROM student_users), 1))");
        }
    }

    public function down(): void
    {
        Schema::table('admin_users', function (Blueprint $table) {
            $table->foreignId('aggregator_id')->nullable()->after('branch_id')->constrained('aggregators')->nullOnDelete();
        });

        DB::statement(<<<'SQL'
            INSERT INTO admin_users (id, name, email, phone, password, remember_token, role, aggregator_id, active, deleted_at, created_at, updated_at)
            SELECT id, name, email, phone, password, remember_token, role, aggregator_id, active, deleted_at, created_at, updated_at
            FROM partner_users
        SQL);

        DB::statement(<<<'SQL'
            INSERT INTO admin_users (id, name, email, phone, password, remember_token, role, active, deleted_at, created_at, updated_at)
            SELECT id, name, email, phone, password, remember_token, 'student', active, deleted_at, created_at, updated_at
            FROM student_users
        SQL);

        Schema::dropIfExists('student_users');
        Schema::dropIfExists('partner_users');

        Schema::rename('admin_users', 'users');
    }
};
