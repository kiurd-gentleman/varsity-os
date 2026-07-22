<?php

namespace Database\Factories;

use App\Models\Appointment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Appointment>
 */
class AppointmentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'purpose' => fake()->randomElement(['Initial Counseling', 'Document Review', 'Visa Prep', 'University Selection', 'Follow-up']),
            'scheduled_at' => fake()->dateTimeBetween('-1 month', '+1 month'),
            'status' => fake()->randomElement(['pending', 'confirmed', 'completed', 'cancelled']),
            'meeting_link' => fake()->boolean(50) ? fake()->url() : null,
            'notes' => fake()->boolean(50) ? fake()->sentence() : null,
        ];
    }
}
