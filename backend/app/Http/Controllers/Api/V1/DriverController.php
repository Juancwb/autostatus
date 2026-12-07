<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\DriverResource;
use App\Models\Driver;
use App\Rules\Cpf;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class DriverController extends Controller
{
    use AuthorizesRequests;

    public function index(Request $request)
    {
        $query = Driver::query()->with('company');

        if (! $request->user()->is_admin) {
            $query->whereIn('company_id', $request->user()->companyIds());
        }

        if ($request->filled('search')) {
            $term = '%'.mb_strtolower($request->string('search')).'%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(name) LIKE ?', [$term])->orWhere('cpf', 'like', $term);
            });
        }

        return DriverResource::collection($query->orderBy('name')->get());
    }

    public function store(Request $request)
    {
        $this->authorize('create', Driver::class);
        $user = $request->user();
        $this->normalize($request);

        $companyId = $request->input('company_id') ?: $user->companyIds()->first();
        $companyId = $companyId ? (int) $companyId : null;

        $data = $request->validate([
            'company_id' => ['nullable', 'integer', 'exists:companies,id'],
            ...$this->rules(),
            'cpf' => ['required', new Cpf,
                Rule::unique('drivers', 'cpf')->where('company_id', $companyId)],
        ], $this->messages());

        if (! $companyId) {
            throw ValidationException::withMessages(['company_id' => 'Selecione a empresa/frota do motorista.']);
        }

        if (! $user->is_admin && ! $user->belongsToCompany($companyId)) {
            throw ValidationException::withMessages([
                'company_id' => 'Você não tem permissão para cadastrar motoristas nesta frota.',
            ]);
        }

        $driver = Driver::create([...$data, 'company_id' => $companyId]);

        return (new DriverResource($driver->load('company')))->response()->setStatusCode(201);
    }

    public function show(Driver $driver)
    {
        $this->authorize('view', $driver);

        return new DriverResource($driver->load('company'));
    }

    public function update(Request $request, Driver $driver)
    {
        $this->authorize('update', $driver);
        $this->normalize($request);

        $rules = array_map(fn ($r) => ['sometimes', ...$r], $this->rules());
        $rules['cpf'] = ['sometimes', 'required', new Cpf,
            Rule::unique('drivers', 'cpf')->where('company_id', $driver->company_id)->ignore($driver->id)];

        $driver->update($request->validate($rules, $this->messages()));

        return new DriverResource($driver->load('company'));
    }

    public function destroy(Driver $driver)
    {
        $this->authorize('delete', $driver);

        // Os veículos que estavam com ele ficam sem motorista (nullOnDelete).
        $driver->delete();

        return response()->json(['message' => 'Motorista excluído com sucesso.']);
    }

    /** CPF, CNH e telefone são gravados só com dígitos. */
    private function normalize(Request $request): void
    {
        foreach (['cpf', 'cnh_number', 'phone'] as $field) {
            if ($request->filled($field)) {
                $request->merge([$field => preg_replace('/\D/', '', $request->input($field))]);
            }
        }

        if ($request->filled('cnh_category')) {
            $request->merge(['cnh_category' => strtoupper($request->input('cnh_category'))]);
        }
    }

    private function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:3', 'max:255'],
            'cnh_number' => ['required', 'digits:11'],
            'cnh_category' => ['required', Rule::in(Driver::CNH_CATEGORIES)],
            'cnh_expires_at' => ['required', 'date'],
            'phone' => ['nullable', 'digits_between:10,11'],
            'active' => ['nullable', 'boolean'],
        ];
    }

    private function messages(): array
    {
        return [
            'cpf.unique' => 'Já existe um motorista com este CPF nesta frota.',
            'cnh_number.digits' => 'O número da CNH deve ter 11 dígitos.',
            'cnh_category.in' => 'Categoria da CNH inválida.',
            'phone.digits_between' => 'Telefone inválido. Informe DDD + número.',
        ];
    }
}
