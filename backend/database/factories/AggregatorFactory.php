<?php

namespace Database\Factories;

use App\Models\Aggregator;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Aggregator>
 */
class AggregatorFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'company' => fake()->company(),
            'country' => fake()->randomElement(['UK', 'USA', 'Canada', 'Australia', 'Germany', 'Korea']),
            'contact_email' => fake()->unique()->companyEmail(),
            'contact_phone' => fake()->numerify('01#########'),
            'status' => fake()->randomElement(['active', 'active', 'active', 'inactive']),
        ];
    }
}
