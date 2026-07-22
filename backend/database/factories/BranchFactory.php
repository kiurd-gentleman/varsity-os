<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<\App\Models\Branch>
 */
class BranchFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->city().' Branch',
            'code' => strtoupper(fake()->unique()->lexify('BR-???')),
            'address' => fake()->address(),
            'branding' => ['primary_color' => fake()->hexColor(), 'logo_url' => null],
            'target_leads' => fake()->numberBetween(20, 200),
            'target_revenue' => fake()->randomFloat(2, 100000, 2000000),
            'status' => fake()->randomElement(['active', 'active', 'active', 'archived', 'closed']),
        ];
    }
}
