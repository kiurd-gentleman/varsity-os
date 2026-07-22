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
        Schema::create('agreement_templates', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->enum('category', ['Student', 'Agent', 'Partner', 'University', 'Vendor', 'Employee']);
            $table->enum('type', ['Service Agreement', 'Commission Agreement', 'MOU', 'NDA', 'Employment Contract', 'Franchise Agreement']);
            $table->text('body'); // mustache-style {{placeholders}}
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('agreement_templates');
    }
};
