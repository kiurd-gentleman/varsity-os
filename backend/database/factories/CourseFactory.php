<?php

namespace Database\Factories;

use App\Models\Course;
use App\Models\University;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Course>
 */
class CourseFactory extends Factory
{
    public function definition(): array
    {
        return [
            'university_id' => University::factory(),
            'name' => fake()->randomElement(['Computer Science', 'Business Administration', 'Data Science', 'Civil Engineering', 'Nursing', 'Law', 'Economics', 'Mechanical Engineering']),
            'degree_level' => fake()->randomElement(Course::DEGREE_LEVELS),
            'subject' => fake()->randomElement(['STEM', 'Business', 'Health', 'Arts', 'Law']),
            'tuition' => fake()->randomFloat(2, 5000, 40000),
            'ielts_min' => fake()->randomFloat(1, 5.5, 7.5),
            'intake' => fake()->randomElement(['Spring 2027', 'Fall 2026', 'Winter 2027', 'Summer 2027']),
            'deadline' => fake()->dateTimeBetween('+1 month', '+8 months')->format('Y-m-d'),
            'is_active' => fake()->boolean(90),
        ];
    }
}
