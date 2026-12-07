<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\CompanyResource;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;

class CompanyController extends Controller
{
    use AuthorizesRequests;

    public function index(Request $request)
    {
        $companies = $request->user()->is_admin
            ? Company::query()
            : $request->user()->companies();

        return CompanyResource::collection($companies->withCount(['vehicles', 'drivers'])->orderBy('name')->get());
    }

    public function store(Request $request)
    {
        $this->authorize('create', Company::class);

        $request->validate([
            'name' => 'required|string|max:255',
            'document' => 'nullable|string|max:50',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string|max:255',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
        ]);

        $company = new Company([
            'name' => $request->name,
            'document' => $request->document,
            'phone' => $request->phone,
            'address' => $request->address,
            'city' => $request->city,
            'state' => $request->state,
        ]);
        $company->owner_id = $request->user()->id;
        $company->save();

        // Attach user to created company
        $request->user()->companies()->attach($company->id, ['role' => 'owner']);

        return (new CompanyResource($company))->response()->setStatusCode(201);
    }

    public function show(Company $company)
    {
        $this->authorize('view', $company);
        return new CompanyResource($company);
    }

    public function update(Request $request, Company $company)
    {
        $this->authorize('update', $company);

        $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'document' => 'nullable|string|max:50',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string|max:255',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
        ]);

        $company->update($request->only('name', 'document', 'phone', 'address', 'city', 'state'));

        return new CompanyResource($company);
    }

    public function destroy(Company $company)
    {
        $this->authorize('delete', $company);

        $company->delete();

        return response()->json(['message' => 'Empresa excluída com sucesso.'], 200);
    }
}
