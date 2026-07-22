<?php

namespace Database\Factories;

use App\Models\AgreementTemplate;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AgreementTemplate>
 */
class AgreementTemplateFactory extends Factory
{
    public function definition(): array
    {
        $category = fake()->randomElement(AgreementTemplate::CATEGORIES);

        return [
            'name' => "{$category} Agreement Template ".fake()->unique()->numberBetween(1, 100000),
            'category' => $category,
            'type' => fake()->randomElement(AgreementTemplate::TYPES),
            'body' => "This agreement is made between VarsityOS and {{subject_name}} on {{date}}.\n\n".
                'Terms: {{terms}}'."\n\nSigned: {{signatory}}",
            'is_active' => fake()->boolean(90),
        ];
    }
}
