<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * These 4 tables previously pointed at the single `users` table with a plain
 * foreignId. Now that logins live in 3 separate tables (admin_users,
 * partner_users, student_users — see the prior migration), a single FK
 * column can no longer express "this could be any of the 3", so each
 * becomes a polymorphic {x}_type + {x}_id pair instead. Ids were preserved
 * across the table split, so backfilling `_type` is just "which of the 3
 * tables does this id exist in" — see AppServiceProvider for the morph map
 * ('admin'/'partner'/'student') these type values correspond to.
 */
return new class extends Migration
{
    public function up(): void
    {
        // messages.sender_id (required, any of the 3 — chat spans staff↔student
        // and staff↔partner/aggregator)
        Schema::table('messages', function (Blueprint $table) {
            $table->dropForeign(['sender_id']);
            $table->string('sender_type')->nullable()->after('sender_id');
        });
        $this->backfillType('messages', 'sender_id', 'sender_type');
        Schema::table('messages', function (Blueprint $table) {
            $table->string('sender_type')->nullable(false)->change();
            $table->index(['sender_type', 'sender_id']);
        });

        // commissions.recipient_user_id (nullable — a staff referral bonus or a
        // partner's commission; aggregators are tracked via the separate
        // aggregator_id column instead and are untouched here)
        Schema::table('commissions', function (Blueprint $table) {
            $table->dropForeign(['recipient_user_id']);
            $table->string('recipient_type')->nullable()->after('recipient_user_id');
        });
        $this->backfillType('commissions', 'recipient_user_id', 'recipient_type');
        Schema::table('commissions', function (Blueprint $table) {
            $table->index(['recipient_type', 'recipient_user_id']);
        });

        // agreements.subject_user_id (nullable — Employee or Agent category
        // agreements link a real account; Student/University/Vendor stay
        // free-text via subject_name until those get real records, per the
        // original migration's own comment)
        Schema::table('agreements', function (Blueprint $table) {
            $table->dropForeign(['subject_user_id']);
            $table->string('subject_type')->nullable()->after('subject_user_id');
        });
        $this->backfillType('agreements', 'subject_user_id', 'subject_type');
        Schema::table('agreements', function (Blueprint $table) {
            $table->index(['subject_type', 'subject_user_id']);
        });

        // activity_log.user_id (nullable, append-only — every portal writes here)
        Schema::table('activity_log', function (Blueprint $table) {
            $table->dropForeign(['user_id']);
            $table->string('user_type')->nullable()->after('user_id');
        });
        $this->backfillType('activity_log', 'user_id', 'user_type');

        // thread_participants.user_id -> participant_type/participant_id (chat
        // membership spans all 3 — this is the one true many-to-many, so it
        // gets a dedicated pivot id column instead of an in-place rename)
        Schema::table('thread_participants', function (Blueprint $table) {
            $table->dropForeign(['user_id']);
            $table->dropUnique(['communication_thread_id', 'user_id']);
            $table->dropIndex(['user_id']);
            $table->unsignedBigInteger('participant_id')->nullable()->after('user_id');
            $table->string('participant_type')->nullable()->after('participant_id');
        });
        DB::statement('UPDATE thread_participants SET participant_id = user_id');
        $this->backfillType('thread_participants', 'participant_id', 'participant_type');
        Schema::table('thread_participants', function (Blueprint $table) {
            $table->unsignedBigInteger('participant_id')->nullable(false)->change();
            $table->string('participant_type')->nullable(false)->change();
            $table->dropColumn('user_id');
            $table->unique(['communication_thread_id', 'participant_type', 'participant_id'], 'thread_participants_thread_participant_unique');
            $table->index(['participant_type', 'participant_id']);
        });
    }

    /** Backfill {typeColumn} by checking which portal table {idColumn} exists in. */
    private function backfillType(string $table, string $idColumn, string $typeColumn): void
    {
        DB::statement(<<<SQL
            UPDATE {$table} SET {$typeColumn} = CASE
                WHEN EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = {$table}.{$idColumn}) THEN 'admin'
                WHEN EXISTS (SELECT 1 FROM partner_users WHERE partner_users.id = {$table}.{$idColumn}) THEN 'partner'
                WHEN EXISTS (SELECT 1 FROM student_users WHERE student_users.id = {$table}.{$idColumn}) THEN 'student'
                ELSE NULL
            END
            WHERE {$idColumn} IS NOT NULL
        SQL);
    }

    public function down(): void
    {
        Schema::table('thread_participants', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->after('participant_type');
        });
        DB::statement('UPDATE thread_participants SET user_id = participant_id');
        Schema::table('thread_participants', function (Blueprint $table) {
            $table->unsignedBigInteger('user_id')->nullable(false)->change();
            $table->dropUnique('thread_participants_thread_participant_unique');
            $table->dropColumn(['participant_id', 'participant_type']);
            $table->unique(['communication_thread_id', 'user_id']);
            $table->index('user_id');
        });

        Schema::table('activity_log', function (Blueprint $table) {
            $table->dropColumn('user_type');
        });

        Schema::table('agreements', function (Blueprint $table) {
            $table->dropColumn('subject_type');
        });

        Schema::table('commissions', function (Blueprint $table) {
            $table->dropColumn('recipient_type');
        });

        Schema::table('messages', function (Blueprint $table) {
            $table->dropColumn('sender_type');
        });
    }
};
