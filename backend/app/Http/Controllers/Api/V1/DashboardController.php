<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MaintenanceResource;
use App\Models\Driver;
use App\Models\Maintenance;
use App\Models\Vehicle;
use Illuminate\Http\Request;

/** Indicadores da frota exibidos na tela inicial. */
class DashboardController extends Controller
{
    public function __invoke(Request $request)
    {
        $user = $request->user();
        $companyIds = $user->is_admin ? null : $user->companyIds();

        $vehicles = Vehicle::query()->when($companyIds, fn ($q) => $q->whereIn('company_id', $companyIds));
        $drivers = Driver::query()->when($companyIds, fn ($q) => $q->whereIn('company_id', $companyIds));
        $maintenances = Maintenance::query()
            ->when($companyIds, fn ($q) => $q->whereHas('vehicle', fn ($v) => $v->whereIn('company_id', $companyIds)));

        $byStatus = (clone $vehicles)->selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status');

        return response()->json([
            'data' => [
                'vehicles' => [
                    'total' => (clone $vehicles)->count(),
                    'by_status' => collect(Vehicle::STATUSES)->mapWithKeys(fn ($s) => [$s => (int) ($byStatus[$s] ?? 0)]),
                ],
                'drivers' => [
                    'active' => (clone $drivers)->where('active', true)->count(),
                    'cnh_expired' => (clone $drivers)->whereDate('cnh_expires_at', '<', today())->count(),
                    'cnh_expiring' => (clone $drivers)->whereBetween('cnh_expires_at', [today(), today()->addDays(30)])->count(),
                ],
                'maintenances' => [
                    'open' => (clone $maintenances)->whereIn('status', [Maintenance::STATUS_SCHEDULED, Maintenance::STATUS_IN_PROGRESS])->count(),
                    'cost_month' => (float) (clone $maintenances)->where('status', Maintenance::STATUS_DONE)
                        ->whereBetween('completed_at', [now()->startOfMonth(), now()->endOfMonth()])->sum('cost'),
                    'km_due' => $this->kmDue($maintenances),
                    'upcoming' => MaintenanceResource::collection(
                        (clone $maintenances)->with('vehicle')
                            ->whereIn('status', [Maintenance::STATUS_SCHEDULED, Maintenance::STATUS_IN_PROGRESS])
                            ->orderBy('scheduled_at')->limit(5)->get()
                    ),
                ],
            ],
        ]);
    }

    /**
     * Manutenções periódicas por km que vencem em até 1.000 km (ou já passaram).
     * Vale o registro mais recente de cada serviço em cada veículo: se o serviço
     * já foi refeito/agendado de novo, o lembrete antigo deixa de contar.
     */
    private function kmDue($maintenances): array
    {
        return (clone $maintenances)->with('vehicle')->orderByDesc('id')->get()
            ->unique(fn (Maintenance $m) => $m->vehicle_id.'|'.mb_strtolower(trim($m->description)))
            ->filter(fn (Maintenance $m) => $m->status === Maintenance::STATUS_DONE && $m->next_mileage !== null)
            ->map(fn (Maintenance $m) => [
                'id' => $m->id,
                'description' => $m->description,
                'next_mileage' => $m->next_mileage,
                'remaining_km' => $m->remainingKm(),
                'vehicle' => ['id' => $m->vehicle->id, 'plate' => $m->vehicle->plate, 'model' => $m->vehicle->model],
            ])
            ->filter(fn ($item) => $item['remaining_km'] <= 1000)
            ->sortBy('remaining_km')->values()->take(5)->all();
    }
}
