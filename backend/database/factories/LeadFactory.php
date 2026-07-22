<?php

namespace Database\Factories;

use App\Models\Lead;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lead>
 */
class LeadFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'phone' => fake()->unique()->numerify('01#########'),
            'email' => fake()->boolean(70) ? fake()->unique()->safeEmail() : null,
            'country_interest' => fake()->randomElement(['UK', 'USA', 'Canada', 'Australia', 'Germany', 'Korea']),
            'course_interest' => fake()->randomElement(['MBA', 'Computer Science', 'Data Science', 'Civil Engineering', 'Nursing', 'MBBS']),
            'budget' => fake()->randomFloat(2, 500000, 5000000),
            'source' => fake()->randomElement(Lead::SOURCES),
            'campaign' => fake()->boolean(50) ? fake()->word() : null,
            'status' => fake()->randomElement(Lead::STATUSES),
            'health' => fake()->randomElement(['hot', 'warm', 'cold']),
            'next_follow_up_at' => fake()->boolean(60) ? fake()->dateTimeBetween('now', '+2 weeks') : null,
            'lost_reason' => null,
        ];
    }
}
