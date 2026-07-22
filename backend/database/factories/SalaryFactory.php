<?php

namespace Database\Factories;

use App\Models\Salary;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Salary>
 */
class SalaryFactory extends Factory
{
    public function definition(): array
    {
        $basic = fake()->randomFloat(2, 20000, 120000);
        $bonus = fake()->boolean(40) ? fake()->randomFloat(2, 1000, 5000) : 0;

        return [
            'month' => now()->startOfMonth()->format('Y-m-d'),
            'basic' => $basic,
            'bonus' => $bonus,
            'net' => $basic + $bonus,
            'status' => fake()->randomElement(['draft', 'finalized', 'paid']),
        ];
    }
}
