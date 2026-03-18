<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Vehicle;
use Illuminate\Http\Request;
use App\Http\Resources\VehicleResource;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;

class VehicleController extends Controller
{
    use AuthorizesRequests;

    public function index(Request $request)
    {
        // Admin gets all, users get only the vehicles from their companies
        $query = Vehicle::query();

        if (! $request->user()->is_admin) {
            $companyIds = $request->user()->companies()->pluck('companies.id');
            $query->whereIn('company_id', $companyIds);
        }

        $vehicles = $query->with('company')->latest()->get();

        return VehicleResource::collection($vehicles);
    }

    public function store(Request $request)
    {
        // We ensure the user provides a valid company_id they belong to, or default to their first company if they only have one.
        $companyIds = $request->user()->companies()->pluck('companies.id');
        
        $request->validate([
            'company_id' => [
                'nullable', 
                'integer',
                // Check if user is admin, or the company_id is valid for this user
                function ($attribute, $value, $fail) use ($request, $companyIds) {
                    if (!$request->user()->is_admin && !$companyIds->contains($value)) {
                        $fail('Você não tem permissão para cadastrar veículos nesta frota.');
                    }
                }
            ],
            'plate' => 'required|string|max:10|unique:vehicles,plate',
            'brand' => 'required|string|max:100',
            'model' => 'required|string|max:100',
            'year' => 'required|integer|min:1900|max:' . (date('Y') + 1),
            'color' => 'nullable|string|max:50',
        ]);

        $companyId = $request->company_id ?? $companyIds->first();

        if (!$companyId && !$request->user()->is_admin) {
            return response()->json(['message' => 'Nenhuma frota vinculada ao usuário.'], 403);
        }

        $vehicle = Vehicle::create([
            'company_id' => $companyId,
            'plate' => $request->plate,
            'brand' => $request->brand,
            'model' => $request->model,
            'year' => $request->year,
            'color' => $request->color,
        ]);

        $vehicle->load('company');

        return new VehicleResource($vehicle);
    }

    public function show(Vehicle $vehicle)
    {
        $this->authorize('view', $vehicle);
        return new VehicleResource($vehicle);
    }

    public function update(Request $request, Vehicle $vehicle)
    {
        $this->authorize('update', $vehicle);

        $request->validate([
            'plate' => 'sometimes|required|string|max:10|unique:vehicles,plate,' . $vehicle->id,
            'brand' => 'sometimes|required|string|max:100',
            'model' => 'sometimes|required|string|max:100',
            'year' => 'sometimes|required|integer|min:1900|max:' . (date('Y') + 1),
            'color' => 'nullable|string|max:50',
        ]);

        $vehicle->update($request->only(['plate', 'brand', 'model', 'year', 'color']));

        return new VehicleResource($vehicle);
    }

    public function destroy(Vehicle $vehicle)
    {
        $this->authorize('delete', $vehicle);
        
        $vehicle->delete();

        return response()->json(['message' => 'Veículo excluído com sucesso.'], 200);
    }
}
