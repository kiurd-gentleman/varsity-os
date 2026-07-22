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
        Schema::create('courses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('university_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->enum('degree_level', ['UG', 'PG', 'PhD', 'Diploma', 'Certificate']);
            $table->string('subject')->nullable();
            $table->decimal('tuition', 12, 2)->nullable();
            $table->decimal('ielts_min', 3, 1)->nullable();
            $table->string('intake')->nullable();
            $table->date('deadline')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['subject', 'degree_level']);
            $table->index('tuition');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('courses');
    }
};
