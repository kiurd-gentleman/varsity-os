<?php

namespace Database\Factories;

use App\Models\VisaApplication;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<VisaApplication>
 */
class VisaApplicationFactory extends Factory
{
    public function definition(): array
    {
        $stage = fake()->randomElement(VisaApplication::STAGES);

        return [
            'stage' => $stage,
            'appointment_date' => $stage !== 'preparing' ? fake()->dateTimeBetween('-1 month', '+2 months') : null,
            'decision' => $stage === 'decision' ? fake()->randomElement(['approved', 'refused', 'pending']) : 'pending',
            'refusal_reason' => null,
            'deadline' => fake()->dateTimeBetween('+1 month', '+6 months')->format('Y-m-d'),
        ];
    }
}
