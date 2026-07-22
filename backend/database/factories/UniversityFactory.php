<?php

namespace Database\Factories;

use App\Models\University;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<University>
 */
class UniversityFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->company().' University',
            'country' => fake()->randomElement(['UK', 'USA', 'Canada', 'Australia', 'Germany', 'Korea', 'Malaysia']),
            'city' => fake()->city(),
            'logo_url' => null,
            'description' => fake()->paragraph(),
            'is_active' => fake()->boolean(90),
        ];
    }
}
