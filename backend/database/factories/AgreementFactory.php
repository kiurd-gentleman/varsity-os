<?php

namespace Database\Factories;

use App\Models\Agreement;
use App\Models\AgreementTemplate;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Agreement>
 */
class AgreementFactory extends Factory
{
    public function definition(): array
    {
        $category = fake()->randomElement(AgreementTemplate::CATEGORIES);

        return [
            'category' => $category,
            'type' => fake()->randomElement(AgreementTemplate::TYPES),
            'subject_name' => fake()->name(),
            'filled_body' => 'This agreement is made between VarsityOS and '.fake()->name().' on '.fake()->date().".\n\nTerms: Standard terms apply.",
            'status' => fake()->randomElement(['draft', 'active', 'active', 'expired']),
            'expiry_date' => fake()->dateTimeBetween('now', '+2 years')->format('Y-m-d'),
        ];
    }
}
