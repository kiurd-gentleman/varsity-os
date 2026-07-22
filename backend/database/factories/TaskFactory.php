<?php

namespace Database\Factories;

use App\Models\Task;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
{
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(5),
            'description' => fake()->boolean(60) ? fake()->paragraph() : null,
            'related_type' => null,
            'related_id' => null,
            'due_at' => fake()->dateTimeBetween('-1 week', '+3 weeks'),
            'priority' => fake()->randomElement(['low', 'med', 'high']),
            'status' => fake()->randomElement(['open', 'open', 'done', 'cancelled']),
        ];
    }
}
