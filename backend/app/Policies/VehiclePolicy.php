<?php

namespace App\Policies;

use App\Models\User;
use App\Models\Vehicle;

/**
 * Regra: o usuário só acessa registros das empresas às quais está vinculado.
 * Administradores do sistema (is_admin) acessam tudo.
 */
class VehiclePolicy
{
    public function before(User $user, string $ability): ?bool
    {
        return $user->is_admin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Vehicle $vehicle): bool
    {
        return $user->belongsToCompany($vehicle->company_id);
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Vehicle $vehicle): bool
    {
        return $user->belongsToCompany($vehicle->company_id);
    }

    public function delete(User $user, Vehicle $vehicle): bool
    {
        return $user->belongsToCompany($vehicle->company_id);
    }
}
