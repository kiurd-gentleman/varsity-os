<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['admin', 'staff', 'partner', 'aggregator', 'student'])
                ->default('student')
                ->after('email');
            $table->enum('staff_level', ['intern', 'associate', 'manager'])
                ->nullable()
                ->after('role');
            $table->foreignId('branch_id')->nullable()->after('staff_level')
                ->constrained('branches')->nullOnDelete();
            $table->string('phone')->nullable()->after('branch_id');
            $table->boolean('active')->default(true)->after('phone');
            $table->softDeletes();

            $table->index(['role', 'staff_level']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('branch_id');
            $table->dropColumn(['role', 'staff_level', 'phone', 'active', 'deleted_at']);
        });
    }
};
