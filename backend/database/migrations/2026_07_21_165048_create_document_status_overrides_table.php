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
        Schema::create('document_status_overrides', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_document_id')->constrained()->cascadeOnDelete();
            $table->foreignId('application_id')->constrained()->cascadeOnDelete();
            $table->enum('status', ['pending', 'approved', 'rejected']);
            $table->string('reason')->nullable();
            $table->foreignId('set_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            // One override per (document, application) pair — normalized, so
            // "every override across all applications" is a real query instead
            // of scanning a JSON map, unlike the old app's statusOverrides.
            $table->unique(['student_document_id', 'application_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('document_status_overrides');
    }
};
