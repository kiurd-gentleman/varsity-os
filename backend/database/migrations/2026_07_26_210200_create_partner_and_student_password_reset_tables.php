<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Separate reset-token tables per portal (rather than sharing the original
 * password_reset_tokens table, keyed only by email) — avoids a token
 * collision in the rare case the same email exists in two portal tables.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('partner_password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('student_password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_password_reset_tokens');
        Schema::dropIfExists('partner_password_reset_tokens');
    }
};
