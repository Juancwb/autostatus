<?php

namespace Database\Factories;

use App\Models\Company;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<\App\Models\Driver> */
class DriverFactory extends Factory
{
    public function definition(): array
    {
        return [
            'company_id' => Company::factory(),
            'name' => fake()->name(),
            'cpf' => self::cpf(),
            'cnh_number' => fake()->numerify('###########'),
            'cnh_category' => 'B',
            'cnh_expires_at' => now()->addYears(2)->toDateString(),
            'phone' => fake()->numerify('119########'),
            'active' => true,
        ];
    }

    public function expiredCnh(): static
    {
        return $this->state(['cnh_expires_at' => now()->subDays(10)->toDateString()]);
    }

    /** Gera um CPF válido (com dígitos verificadores corretos). */
    public static function cpf(): string
    {
        $n = array_map(fn () => random_int(0, 9), range(1, 9));
        for ($t = 9; $t < 11; $t++) {
            $sum = 0;
            for ($i = 0; $i < $t; $i++) {
                $sum += $n[$i] * (($t + 1) - $i);
            }
            $n[$t] = ((10 * $sum) % 11) % 10;
        }

        return implode('', $n);
    }
}
