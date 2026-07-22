<?php

namespace Database\Factories;

use App\Models\FinancialItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FinancialItem>
 */
class FinancialItemFactory extends Factory
{
    public function definition(): array
    {
        return [
            'fee_type' => fake()->randomElement(FinancialItem::FEE_TYPES),
            'amount' => fake()->randomFloat(2, 5000, 150000),
            'discount' => fake()->boolean(20) ? fake()->randomFloat(2, 500, 5000) : 0,
            'currency' => 'BDT',
            'status' => 'pending',
        ];
    }
}
