<?php

namespace Database\Factories;

use App\Models\Banner;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Banner>
 */
class BannerFactory extends Factory
{
    public function definition(): array
    {
        $starts = fake()->dateTimeBetween('-1 month', 'now');

        return [
            'title' => fake()->sentence(4),
            'image_url' => null,
            'link_url' => fake()->url(),
            'starts_at' => $starts,
            'ends_at' => (clone $starts)->modify('+'.fake()->numberBetween(30, 90).' days'),
            'is_active' => fake()->boolean(80),
            'clicks' => fake()->numberBetween(0, 5000),
        ];
    }
}
