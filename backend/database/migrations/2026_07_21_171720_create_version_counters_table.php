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
        Schema::create('version_counters', function (Blueprint $table) {
            $table->string('target_type');
            $table->unsignedBigInteger('target_id');
            $table->unsignedInteger('next_version')->default(1);

            $table->primary(['target_type', 'target_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('version_counters');
    }
};
