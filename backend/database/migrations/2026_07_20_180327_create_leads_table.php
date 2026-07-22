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
        Schema::create('leads', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('phone');
            $table->string('email')->nullable();
            $table->string('country_interest')->nullable();
            $table->string('course_interest')->nullable();
            $table->decimal('budget', 12, 2)->nullable();
            $table->enum('source', ['Facebook', 'Walk-in', 'Referral', 'Website', 'WhatsApp', 'Agent', 'Coaching Partner', 'Other'])
                ->default('Other');
            $table->string('campaign')->nullable();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('status', ['New', 'Contacted', 'Counseling', 'Interested', 'Documents', 'Ready to Convert', 'Converted', 'Lost'])
                ->default('New');
            $table->enum('health', ['hot', 'warm', 'cold'])->nullable();
            $table->timestamp('next_follow_up_at')->nullable();
            $table->string('lost_reason')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index('phone');
            $table->index('email');
            $table->index('status');
            $table->index('next_follow_up_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('leads');
    }
};
