<?php

namespace App\Services;

use App\Models\Client;
use App\Models\FinancialItem;
use App\Models\FinancialLedgerEntry;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Admin\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Ported from financeCore.js. Status state machine (pending -> invoiced ->
 * partially_paid -> paid) is derived from verified payments, never set
 * directly. The ledger is append-only; every money-moving action writes a
 * ledger row rather than mutating a running total.
 */
class FinanceService
{
    public function createItem(Client $client, array $data, User $createdBy): FinancialItem
    {
        return DB::transaction(function () use ($client, $data, $createdBy) {
            $item = FinancialItem::create([
                ...$data,
                'client_id' => $client->id,
                'branch_id' => $createdBy->branch_id,
                'created_by' => $createdBy->id,
            ]);

            FinancialLedgerEntry::create([
                'financial_item_id' => $item->id,
                'type' => 'charge',
                'debit' => $item->netAmount(),
                'description' => "Charge created: {$item->fee_type}",
                'created_by' => $createdBy->id,
            ]);

            return $item;
        });
    }

    public function recordPayment(FinancialItem $item, array $data, User $recordedBy): Payment
    {
        return Payment::create([
            'financial_item_id' => $item->id,
            'amount' => $data['amount'],
            'method' => $data['method'],
            'receipt_no' => 'RCPT-'.now()->format('Ymd').'-'.Str::upper(Str::random(6)),
            'verification_status' => 'pending_verification',
            'branch_id' => $recordedBy->branch_id,
            'note' => $data['note'] ?? null,
            'created_by' => $recordedBy->id,
        ]);
    }

    public function verifyPayment(Payment $payment, User $verifiedBy): Payment
    {
        return DB::transaction(function () use ($payment, $verifiedBy) {
            $payment->update(['verification_status' => 'verified', 'verified_by' => $verifiedBy->id]);

            $item = $payment->financialItem;

            FinancialLedgerEntry::create([
                'financial_item_id' => $item->id,
                'type' => 'payment',
                'credit' => $payment->amount,
                'description' => "Payment verified: {$payment->receipt_no}",
                'created_by' => $verifiedBy->id,
            ]);

            $this->issueInvoiceIfMissing($item, $payment);
            $this->recalculateStatus($item);

            return $payment;
        });
    }

    public function rejectPayment(Payment $payment, User $rejectedBy): Payment
    {
        $payment->update(['verification_status' => 'rejected', 'verified_by' => $rejectedBy->id]);

        return $payment;
    }

    public function issueRefund(FinancialItem $item, float $amount, string $reason, User $issuedBy): FinancialLedgerEntry
    {
        return DB::transaction(function () use ($item, $amount, $reason, $issuedBy) {
            $entry = FinancialLedgerEntry::create([
                'financial_item_id' => $item->id,
                'type' => 'refund',
                'debit' => $amount,
                'description' => "Refund: {$reason}",
                'created_by' => $issuedBy->id,
            ]);

            $this->recalculateStatus($item);

            return $entry;
        });
    }

    private function issueInvoiceIfMissing(FinancialItem $item, Payment $payment): void
    {
        if ($item->invoices()->exists()) {
            return;
        }

        Invoice::create([
            'financial_item_id' => $item->id,
            'number' => 'INV-'.now()->format('Ymd').'-'.str_pad((string) $item->id, 5, '0', STR_PAD_LEFT),
            'amount' => $item->netAmount(),
            'issued_at' => now(),
        ]);
    }

    private function recalculateStatus(FinancialItem $item): void
    {
        $item->refresh();
        $paid = $item->totalVerifiedPaid();

        $status = match (true) {
            $paid <= 0 => $item->invoices()->exists() ? 'invoiced' : 'pending',
            $paid < $item->netAmount() => 'partially_paid',
            default => 'paid',
        };

        $item->update(['status' => $status]);
    }
}
