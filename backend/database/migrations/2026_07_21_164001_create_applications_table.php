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
        Schema::create('applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->foreignId('university_id')->constrained();
            $table->foreignId('course_id')->nullable()->constrained()->nullOnDelete();
            $table->string('intake')->nullable();
            $table->enum('status', ['draft', 'submitted', 'under_review', 'offer', 'conditional_offer', 'rejected', 'withdrawn'])
                ->default('draft');
            $table->json('checklist')->nullable();
            $table->text('offer_conditions')->nullable();
            $table->string('offer_letter_url')->nullable();
            $table->date('deadline')->nullable();
            $table->foreignId('aggregator_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();

            $table->index('status');
            $table->index('deadline');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('applications');
    }
};
