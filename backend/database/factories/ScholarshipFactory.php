<?php

namespace Database\Factories;

use App\Models\Scholarship;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Scholarship>
 */
class ScholarshipFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->company().' Scholarship',
            'country' => fake()->randomElement(['UK', 'USA', 'Canada', 'Australia', 'Germany', 'Korea']),
            'level' => fake()->randomElement(Scholarship::LEVELS),
            'description' => fake()->paragraph(),
            'tags' => fake()->randomElements(['fully-funded', 'partial', 'merit-based', 'need-based', 'STEM'], 2),
            'deadline_text' => fake()->boolean(70) ? null : fake()->randomElement(['October, Annual', 'Rolling', 'February, Annual']),
            'deadline_date' => fake()->boolean(70) ? fake()->dateTimeBetween('+1 month', '+10 months')->format('Y-m-d') : null,
            'is_active' => fake()->boolean(85),
        ];
    }
}
