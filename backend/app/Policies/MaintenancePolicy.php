<?php

namespace App\Policies;

use App\Models\User;
use App\Models\Maintenance;

/**
 * Regra: o usuário só acessa registros das empresas às quais está vinculado.
 * Administradores do sistema (is_admin) acessam tudo.
 */
class MaintenancePolicy
{
    public function before(User $user, string $ability): ?bool
    {
        return $user->is_admin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Maintenance $maintenance): bool
    {
        return $user->belongsToCompany($maintenance->vehicle->company_id);
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Maintenance $maintenance): bool
    {
        return $user->belongsToCompany($maintenance->vehicle->company_id);
    }

    public function delete(User $user, Maintenance $maintenance): bool
    {
        return $user->belongsToCompany($maintenance->vehicle->company_id);
    }
}
