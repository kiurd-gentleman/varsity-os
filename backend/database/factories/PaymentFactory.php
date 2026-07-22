<?php

namespace Database\Factories;

use App\Models\Payment;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Payment>
 */
class PaymentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'amount' => fake()->randomFloat(2, 2000, 100000),
            'method' => fake()->randomElement(Payment::METHODS),
            'receipt_no' => 'RCPT-'.now()->format('Ymd').'-'.Str::upper(Str::random(6)),
            'verification_status' => 'pending_verification',
            'gateway_transaction_id' => fake()->boolean(30) ? fake()->uuid() : null,
            'note' => fake()->boolean(30) ? fake()->sentence() : null,
        ];
    }
}
