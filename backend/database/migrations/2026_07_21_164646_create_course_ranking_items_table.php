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
        Schema::create('course_ranking_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_ranking_id')->constrained()->cascadeOnDelete();
            $table->foreignId('course_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('position');
            $table->string('note')->nullable();
            $table->timestamps();

            $table->unique(['course_ranking_id', 'course_id']);
            $table->index(['course_ranking_id', 'position']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('course_ranking_items');
    }
};
