<?php

namespace Database\Factories;

use App\Models\Application;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Application>
 */
class ApplicationFactory extends Factory
{
    public function definition(): array
    {
        return [
            'intake' => fake()->randomElement(['Spring 2027', 'Fall 2026', 'Winter 2027']),
            'status' => fake()->randomElement(Application::STATUSES),
            'offer_conditions' => fake()->boolean(30) ? fake()->sentence() : null,
            'offer_letter_url' => null,
            'deadline' => fake()->dateTimeBetween('+1 month', '+8 months')->format('Y-m-d'),
        ];
    }
}
