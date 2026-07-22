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
        Schema::create('scholarships', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('country')->nullable();
            $table->enum('level', ['Bachelor', 'Master', 'PhD', 'Diploma', 'Any Level'])->default('Any Level');
            $table->text('description')->nullable();
            $table->json('tags')->nullable();
            // Free-text deadline (old app supports both real dates and text like
            // "October, Annual"); deadline_date is populated only when it parses.
            $table->string('deadline_text')->nullable();
            $table->date('deadline_date')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index('is_active');
            $table->index('deadline_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('scholarships');
    }
};
