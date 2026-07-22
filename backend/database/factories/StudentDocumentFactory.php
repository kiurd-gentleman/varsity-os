<?php

namespace Database\Factories;

use App\Models\StudentDocument;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StudentDocument>
 */
class StudentDocumentFactory extends Factory
{
    public function definition(): array
    {
        $type = fake()->randomElement(StudentDocument::TYPES);

        return [
            'type' => $type,
            'file_path' => "seed/documents/{$type}-".fake()->uuid().'.pdf',
            'file_name' => ucfirst($type).'.pdf',
            'mime' => 'application/pdf',
            'size' => fake()->numberBetween(50_000, 5_000_000),
            'status' => fake()->randomElement(['pending', 'approved', 'approved', 'rejected']),
            'reject_reason' => null,
            'expiry_date' => in_array($type, ['passport', 'ielts'], true) ? fake()->dateTimeBetween('+6 months', '+5 years')->format('Y-m-d') : null,
        ];
    }
}
