<?php

namespace Database\Factories;

use App\Models\CommunicationThread;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CommunicationThread>
 */
class CommunicationThreadFactory extends Factory
{
    public function definition(): array
    {
        return [
            'subject' => fake()->boolean(70) ? fake()->sentence(4) : null,
        ];
    }
}
