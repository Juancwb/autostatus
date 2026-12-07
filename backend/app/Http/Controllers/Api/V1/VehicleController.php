<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\VehicleResource;
use App\Models\Driver;
use App\Models\Vehicle;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class VehicleController extends Controller
{
    use AuthorizesRequests;

    /** Placa no padrão antigo (ABC1234) ou Mercosul (ABC1D23), já normalizada. */
    private const PLATE_REGEX = '/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/';

    public function index(Request $request)
    {
        $query = Vehicle::query()->with(['company', 'driver']);

        if (! $request->user()->is_admin) {
            $query->whereIn('company_id', $request->user()->companyIds());
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        if ($request->filled('search')) {
            $term = '%'.mb_strtolower($request->string('search')).'%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(plate) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(brand) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(model) LIKE ?', [$term]);
            });
        }

        return VehicleResource::collection($query->latest()->get());
    }

    public function store(Request $request)
    {
        $this->authorize('create', Vehicle::class);
        $user = $request->user();

        if ($request->filled('plate')) {
            $request->merge(['plate' => Vehicle::normalizePlate($request->input('plate'))]);
        }

        $data = $request->validate([
            'company_id' => ['nullable', 'integer', 'exists:companies,id'],
            ...$this->rules(),
            'plate' => ['required', 'string', 'regex:'.self::PLATE_REGEX, 'unique:vehicles,plate'],
        ], $this->messages());

        $companyId = $data['company_id'] ?? $user->companyIds()->first();
        $companyId = $companyId ? (int) $companyId : null;

        if (! $companyId) {
            throw ValidationException::withMessages([
                'company_id' => 'Selecione a empresa/frota do veículo.',
            ]);
        }

        if (! $user->is_admin && ! $user->belongsToCompany($companyId)) {
            throw ValidationException::withMessages([
                'company_id' => 'Você não tem permissão para cadastrar veículos nesta frota.',
            ]);
        }

        $this->ensureDriverIsValid($data['driver_id'] ?? null, (int) $companyId);

        $vehicle = Vehicle::create([...$data, 'company_id' => $companyId]);

        return (new VehicleResource($vehicle->load(['company', 'driver'])))
            ->response()->setStatusCode(201);
    }

    public function show(Vehicle $vehicle)
    {
        $this->authorize('view', $vehicle);

        return new VehicleResource($vehicle->load(['company', 'driver']));
    }

    public function update(Request $request, Vehicle $vehicle)
    {
        $this->authorize('update', $vehicle);

        if ($request->filled('plate')) {
            $request->merge(['plate' => Vehicle::normalizePlate($request->input('plate'))]);
        }

        $rules = array_map(fn ($r) => ['sometimes', ...$r], $this->rules());
        $rules['plate'] = ['sometimes', 'required', 'string', 'regex:'.self::PLATE_REGEX,
            Rule::unique('vehicles', 'plate')->ignore($vehicle->id)];

        $data = $request->validate($rules, $this->messages());

        if (array_key_exists('driver_id', $data)) {
            $this->ensureDriverIsValid($data['driver_id'], $vehicle->company_id);
        }

        if (isset($data['mileage']) && $data['mileage'] < $vehicle->mileage) {
            throw ValidationException::withMessages([
                'mileage' => 'A quilometragem não pode ser menor que a atual ('.number_format($vehicle->mileage, 0, ',', '.').' km).',
            ]);
        }

        $vehicle->update($data);

        return new VehicleResource($vehicle->load(['company', 'driver']));
    }

    public function destroy(Vehicle $vehicle)
    {
        $this->authorize('delete', $vehicle);

        $vehicle->delete();

        return response()->json(['message' => 'Veículo excluído com sucesso.']);
    }

    private function rules(): array
    {
        return [
            'driver_id' => ['nullable', 'integer', 'exists:drivers,id'],
            'brand' => ['required', 'string', 'max:100'],
            'model' => ['required', 'string', 'max:100'],
            'year' => ['required', 'integer', 'min:1950', 'max:'.(date('Y') + 1)],
            'color' => ['nullable', 'string', 'max:50'],
            'status' => ['nullable', Rule::in(Vehicle::STATUSES)],
            'mileage' => ['nullable', 'integer', 'min:0', 'max:9999999'],
        ];
    }

    private function messages(): array
    {
        return [
            'plate.regex' => 'Placa inválida. Use o formato ABC1234 ou ABC1D23.',
            'plate.unique' => 'Já existe um veículo cadastrado com esta placa.',
            'year.min' => 'O ano deve ser a partir de 1950.',
            'year.max' => 'O ano não pode ser maior que '.(date('Y') + 1).'.',
            'status.in' => 'Status inválido.',
        ];
    }

    /** O motorista precisa ser da mesma empresa, estar ativo e com a CNH válida. */
    private function ensureDriverIsValid(?int $driverId, int $companyId): void
    {
        if (! $driverId) {
            return;
        }

        $driver = Driver::find($driverId);

        if ((int) $driver->company_id !== (int) $companyId) {
            throw ValidationException::withMessages(['driver_id' => 'O motorista não pertence a esta frota.']);
        }

        if (! $driver->active) {
            throw ValidationException::withMessages(['driver_id' => 'O motorista está inativo.']);
        }

        if ($driver->cnhExpired()) {
            throw ValidationException::withMessages(['driver_id' => 'A CNH do motorista está vencida.']);
        }
    }
}
