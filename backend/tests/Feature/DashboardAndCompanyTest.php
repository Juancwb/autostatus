<?php

namespace Tests\Feature;

use App\Models\Driver;
use App\Models\Maintenance;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardAndCompanyTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_mostra_indicadores_apenas_da_propria_frota(): void
    {
        [, $company] = $this->actingAsOwner();
        $v1 = Vehicle::factory()->create(['company_id' => $company->id, 'status' => 'disponivel']);
        Vehicle::factory()->create(['company_id' => $company->id, 'status' => 'manutencao']);
        Vehicle::factory()->create(['company_id' => $this->otherCompany()->id]);
        Driver::factory()->create(['company_id' => $company->id]);
        Driver::factory()->expiredCnh()->create(['company_id' => $company->id]);
        Maintenance::factory()->create(['vehicle_id' => $v1->id, 'status' => 'agendada']);
        Maintenance::factory()->create([
            'vehicle_id' => $v1->id, 'status' => 'concluida', 'cost' => 150.50,
            'scheduled_at' => now()->startOfMonth(), 'completed_at' => now()->startOfMonth(),
        ]);

        $this->getJson('/api/v1/dashboard')
            ->assertOk()
            ->assertJsonPath('data.vehicles.total', 2)
            ->assertJsonPath('data.vehicles.by_status.manutencao', 1)
            ->assertJsonPath('data.drivers.active', 2)
            ->assertJsonPath('data.drivers.cnh_expired', 1)
            ->assertJsonPath('data.maintenances.open', 1)
            ->assertJsonPath('data.maintenances.cost_month', 150.5)
            ->assertJsonCount(1, 'data.maintenances.upcoming');
    }

    public function test_cria_e_atualiza_empresa(): void
    {
        $this->actingAsOwner();

        $id = $this->postJson('/api/v1/companies', ['name' => 'Filial Sul'])
            ->assertCreated()->json('data.id');

        $this->putJson("/api/v1/companies/{$id}", ['city' => 'Curitiba', 'state' => 'PR'])
            ->assertOk()->assertJsonPath('data.city', 'Curitiba');

        $this->getJson('/api/v1/companies')->assertJsonCount(2, 'data');
    }

    public function test_nao_altera_empresa_de_outro_usuario(): void
    {
        $this->actingAsOwner();
        $other = $this->otherCompany();

        $this->putJson("/api/v1/companies/{$other->id}", ['name' => 'Hack'])->assertForbidden();
        $this->deleteJson("/api/v1/companies/{$other->id}")->assertForbidden();
    }
}
