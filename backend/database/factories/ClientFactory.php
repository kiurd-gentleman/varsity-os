<?php

namespace Database\Factories;

use App\Models\Client;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Client>
 */
class ClientFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'dob' => fake()->dateTimeBetween('-30 years', '-18 years')->format('Y-m-d'),
            'phone' => fake()->unique()->numerify('01#########'),
            'email' => fake()->unique()->safeEmail(),
            'address' => fake()->address(),
            'academic' => [
                'ssc_gpa' => fake()->randomFloat(2, 3, 5),
                'hsc_gpa' => fake()->randomFloat(2, 3, 5),
                'bachelor_cgpa' => fake()->randomFloat(2, 2.5, 4),
            ],
            'ielts' => fake()->randomFloat(1, 5, 9),
            'pte' => fake()->boolean(40) ? fake()->randomFloat(1, 50, 90) : null,
            'passport_no' => strtoupper(fake()->unique()->bothify('??#######')),
            'passport_expiry' => fake()->dateTimeBetween('+1 year', '+10 years')->format('Y-m-d'),
            'target_countries' => fake()->randomElements(['UK', 'USA', 'Canada', 'Australia', 'Germany'], fake()->numberBetween(1, 3)),
            'budget' => fake()->randomFloat(2, 500000, 5000000),
            'status' => fake()->randomElement(['active', 'applied', 'offer', 'visa', 'enrolled', 'inactive']),
        ];
    }
}
