<?php

namespace Tests;

use App\Models\Company;
use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Sanctum\Sanctum;

abstract class TestCase extends BaseTestCase
{
    /** Cria um usuário dono de uma empresa e autentica como ele. */
    protected function actingAsOwner(): array
    {
        $user = User::factory()->create();
        $company = Company::factory()->create(['owner_id' => $user->id]);
        $user->companies()->attach($company->id, ['role' => 'owner']);

        Sanctum::actingAs($user);

        return [$user, $company];
    }

    /** Empresa de outro usuário (para testar isolamento entre frotas). */
    protected function otherCompany(): Company
    {
        $other = User::factory()->create();
        $company = Company::factory()->create(['owner_id' => $other->id]);
        $other->companies()->attach($company->id, ['role' => 'owner']);

        return $company;
    }
}
