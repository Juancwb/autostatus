<?php

namespace Database\Factories;

use App\Models\Company;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<\App\Models\Vehicle> */
class VehicleFactory extends Factory
{
    public function definition(): array
    {
        return [
            'company_id' => Company::factory(),
            'plate' => strtoupper(fake()->unique()->bothify('???#?##')),
            'brand' => fake()->randomElement(['Fiat', 'Volkswagen', 'Toyota', 'Chevrolet', 'Renault']),
            'model' => fake()->randomElement(['Strada', 'Saveiro', 'Hilux', 'Onix', 'Master']),
            'year' => fake()->numberBetween(2015, (int) date('Y')),
            'color' => fake()->randomElement(['Branco', 'Prata', 'Preto']),
            'status' => 'disponivel',
            'mileage' => fake()->numberBetween(1000, 150000),
        ];
    }
}
