<?php

namespace Database\Factories;

use App\Models\Vehicle;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<\App\Models\Maintenance> */
class MaintenanceFactory extends Factory
{
    public function definition(): array
    {
        return [
            'vehicle_id' => Vehicle::factory(),
            'type' => 'preventiva',
            'description' => 'Troca de óleo e filtros',
            'scheduled_at' => now()->addDays(7)->toDateString(),
            'cost' => 350.00,
            'status' => 'agendada',
        ];
    }
}
