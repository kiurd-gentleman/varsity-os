<?php

namespace Database\Factories;

use App\Models\UtmLink;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<UtmLink>
 */
class UtmLinkFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->words(3, true),
            'base_url' => fake()->url(),
            'utm_source' => fake()->randomElement(['facebook', 'google', 'youtube', 'tiktok', 'newsletter']),
            'utm_medium' => fake()->randomElement(['cpc', 'social', 'email', 'organic']),
            'utm_campaign' => fake()->randomElement(['spring-intake', 'fall-intake', 'scholarship-push', 'brand-awareness']),
            'utm_content' => fake()->boolean(60) ? fake()->word() : null,
            'clicks' => fake()->numberBetween(0, 3000),
        ];
    }
}
