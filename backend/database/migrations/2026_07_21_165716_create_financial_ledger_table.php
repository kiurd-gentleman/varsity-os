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
        Schema::create('financial_ledger', function (Blueprint $table) {
            $table->id();
            $table->foreignId('financial_item_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['charge', 'payment', 'refund', 'correction']);
            $table->decimal('debit', 12, 2)->default(0);
            $table->decimal('credit', 12, 2)->default(0);
            $table->string('description')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            // Append-only by convention at the app layer (no update()/delete()
            // exposed anywhere in FinanceService or its controller) — a real
            // production deploy should additionally REVOKE UPDATE/DELETE on
            // this table for the app's DB role, skipped here since the local
            // dev DB user is the Postgres superuser and a REVOKE against it
            // would be a no-op.
            $table->timestamp('created_at')->useCurrent();

            $table->index('financial_item_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('financial_ledger');
    }
};
