<?php

namespace Database\Factories;

use App\Models\Commission;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Commission>
 */
class CommissionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'type' => fake()->randomElement(Commission::TYPES),
            'amount' => fake()->randomFloat(2, 1000, 20000),
            'currency' => 'BDT',
            'status' => fake()->randomElement(['pending', 'approved', 'paid']),
            'calc_breakdown' => ['seeded' => true],
        ];
    }
}
