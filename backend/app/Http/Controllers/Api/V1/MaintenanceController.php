<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MaintenanceResource;
use App\Models\Maintenance;
use App\Models\Vehicle;
use App\Services\MaintenanceService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class MaintenanceController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private MaintenanceService $service)
    {
    }

    public function index(Request $request)
    {
        $query = Maintenance::query()->with('vehicle');

        if (! $request->user()->is_admin) {
            $query->whereHas('vehicle', fn ($q) => $q->whereIn('company_id', $request->user()->companyIds()));
        }

        if ($request->filled('vehicle_id')) {
            $query->where('vehicle_id', $request->integer('vehicle_id'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return MaintenanceResource::collection($query->orderByDesc('scheduled_at')->orderByDesc('id')->get());
    }

    public function store(Request $request)
    {
        $this->authorize('create', Maintenance::class);

        $data = $request->validate([
            'vehicle_id' => ['required', 'integer', 'exists:vehicles,id'],
            ...$this->rules(),
        ], $this->messages());

        $vehicle = Vehicle::findOrFail($data['vehicle_id']);
        $this->ensureNextMileageIsAhead($data, null, $vehicle);

        if (! $request->user()->is_admin && ! $request->user()->belongsToCompany($vehicle->company_id)) {
            throw ValidationException::withMessages([
                'vehicle_id' => 'Você não tem permissão para registrar manutenção neste veículo.',
            ]);
        }

        $maintenance = $this->service->save(new Maintenance, $data);

        return (new MaintenanceResource($maintenance))->response()->setStatusCode(201);
    }

    public function show(Maintenance $maintenance)
    {
        $this->authorize('view', $maintenance);

        return new MaintenanceResource($maintenance->load('vehicle'));
    }

    public function update(Request $request, Maintenance $maintenance)
    {
        $this->authorize('update', $maintenance);

        $rules = array_map(fn ($r) => ['sometimes', ...$r], $this->rules());
        $data = $request->validate($rules, $this->messages());
        $this->ensureNextMileageIsAhead($data, $maintenance, $maintenance->vehicle);

        return new MaintenanceResource($this->service->save($maintenance, $data));
    }

    public function destroy(Maintenance $maintenance)
    {
        $this->authorize('delete', $maintenance);

        $this->service->delete($maintenance);

        return response()->json(['message' => 'Manutenção excluída com sucesso.']);
    }

    /** A próxima troca precisa ficar à frente do km do serviço (ou do km atual do veículo). */
    private function ensureNextMileageIsAhead(array $data, ?Maintenance $maintenance, Vehicle $vehicle): void
    {
        $next = $data['next_mileage'] ?? null;
        if ($next === null) {
            return;
        }

        $base = array_key_exists('mileage', $data) ? $data['mileage'] : $maintenance?->mileage;
        $base ??= $vehicle->mileage;

        if ((int) $next <= (int) $base) {
            throw ValidationException::withMessages([
                'next_mileage' => 'A próxima manutenção deve ser em um km maior que '.number_format((int) $base, 0, ',', '.').' km.',
            ]);
        }
    }

    private function rules(): array
    {
        return [
            'type' => ['required', Rule::in(Maintenance::TYPES)],
            'description' => ['required', 'string', 'min:3', 'max:500'],
            'scheduled_at' => ['required', 'date'],
            'completed_at' => ['nullable', 'date', 'after_or_equal:scheduled_at'],
            'cost' => ['nullable', 'numeric', 'min:0', 'max:9999999'],
            'mileage' => ['nullable', 'integer', 'min:0', 'max:9999999'],
            'next_mileage' => ['nullable', 'integer', 'min:1', 'max:9999999'],
            'status' => ['nullable', Rule::in(Maintenance::STATUSES)],
        ];
    }

    private function messages(): array
    {
        return [
            'type.in' => 'Tipo inválido. Use preventiva ou corretiva.',
            'status.in' => 'Status inválido.',
            'completed_at.after_or_equal' => 'A data de conclusão não pode ser anterior à data agendada.',
        ];
    }
}
