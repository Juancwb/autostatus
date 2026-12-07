<?php

namespace App\Services;

use App\Models\Maintenance;
use App\Models\Vehicle;
use Illuminate\Support\Facades\DB;

/**
 * Regras de negócio das manutenções e seu efeito no status do veículo:
 *  - manutenção "em_andamento"  => veículo fica "manutencao";
 *  - manutenção "concluida"     => registra a data de conclusão, atualiza a quilometragem
 *                                  e devolve o veículo para "disponivel" quando não houver
 *                                  outra manutenção em andamento.
 */
class MaintenanceService
{
    public function save(Maintenance $maintenance, array $data): Maintenance
    {
        return DB::transaction(function () use ($maintenance, $data) {
            $maintenance->fill($data);

            if ($maintenance->status === Maintenance::STATUS_DONE && ! $maintenance->completed_at) {
                $maintenance->completed_at = now()->startOfDay();

                // Concluída antes do dia agendado: foi antecipada, então a data
                // agendada acompanha (evita "concluída antes de agendada").
                if ($maintenance->scheduled_at && $maintenance->completed_at->lt($maintenance->scheduled_at)) {
                    $maintenance->scheduled_at = $maintenance->completed_at;
                }
            }

            if ($maintenance->status !== Maintenance::STATUS_DONE) {
                $maintenance->completed_at = null;
            }

            $maintenance->save();

            $this->syncVehicle($maintenance->vehicle()->first(), $maintenance);

            return $maintenance->load('vehicle');
        });
    }

    public function delete(Maintenance $maintenance): void
    {
        DB::transaction(function () use ($maintenance) {
            $vehicle = $maintenance->vehicle;
            $maintenance->delete();
            $this->syncVehicle($vehicle);
        });
    }

    public function syncVehicle(Vehicle $vehicle, ?Maintenance $changed = null): void
    {
        if ($changed && $changed->status === Maintenance::STATUS_DONE && $changed->mileage > $vehicle->mileage) {
            $vehicle->mileage = $changed->mileage;
        }

        $hasOpen = $vehicle->maintenances()
            ->where('status', Maintenance::STATUS_IN_PROGRESS)
            ->exists();

        if ($hasOpen) {
            $vehicle->status = Vehicle::STATUS_MAINTENANCE;
        } elseif ($vehicle->status === Vehicle::STATUS_MAINTENANCE) {
            $vehicle->status = Vehicle::STATUS_AVAILABLE;
        }

        $vehicle->save();
    }
}
