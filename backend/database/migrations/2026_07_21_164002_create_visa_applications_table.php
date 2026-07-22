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
        Schema::create('visa_applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->unique()->constrained()->cascadeOnDelete();
            $table->enum('stage', ['preparing', 'submitted', 'biometrics', 'decision'])->default('preparing');
            $table->timestamp('appointment_date')->nullable();
            $table->enum('decision', ['pending', 'approved', 'refused'])->default('pending');
            $table->string('refusal_reason')->nullable();
            $table->date('deadline')->nullable();
            $table->timestamps();

            $table->index('stage');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('visa_applications');
    }
};
