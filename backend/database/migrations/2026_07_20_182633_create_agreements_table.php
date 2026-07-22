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
        Schema::create('agreements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('template_id')->nullable()->constrained('agreement_templates')->nullOnDelete();
            $table->enum('category', ['Student', 'Agent', 'Partner', 'University', 'Vendor', 'Employee']);
            $table->enum('type', ['Service Agreement', 'Commission Agreement', 'MOU', 'NDA', 'Employment Contract', 'Franchise Agreement']);
            // Freeform subject name now; subject_user_id covers Partner/Aggregator/
            // Employee (real users) — Student/University/Vendor get a real FK once
            // those models exist (Phase 4+).
            $table->string('subject_name');
            $table->foreignId('subject_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->longText('filled_body');
            $table->enum('status', ['draft', 'active', 'expired'])->default('draft');
            $table->date('expiry_date')->nullable();
            $table->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('status');
            $table->index('expiry_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('agreements');
    }
};
