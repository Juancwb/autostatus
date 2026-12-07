<?php

namespace Tests\Feature;

use App\Models\Maintenance;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MaintenanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_registra_manutencao_agendada_sem_alterar_o_veiculo(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id]);

        $this->postJson('/api/v1/maintenances', [
            'vehicle_id' => $vehicle->id,
            'type' => 'preventiva',
            'description' => 'Troca de óleo',
            'scheduled_at' => now()->addDays(3)->toDateString(),
            'cost' => 300,
        ])->assertCreated()->assertJsonPath('data.status', 'agendada');

        $this->assertSame('disponivel', $vehicle->fresh()->status);
    }

    public function test_manutencao_em_andamento_coloca_veiculo_em_manutencao(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id]);

        $this->postJson('/api/v1/maintenances', [
            'vehicle_id' => $vehicle->id,
            'type' => 'corretiva',
            'description' => 'Freios',
            'scheduled_at' => now()->toDateString(),
            'status' => 'em_andamento',
        ])->assertCreated();

        $this->assertSame('manutencao', $vehicle->fresh()->status);
    }

    public function test_concluir_libera_veiculo_registra_data_e_atualiza_km(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id, 'status' => 'manutencao', 'mileage' => 10000]);
        $maintenance = Maintenance::factory()->create(['vehicle_id' => $vehicle->id, 'status' => 'em_andamento']);

        $this->putJson("/api/v1/maintenances/{$maintenance->id}", ['status' => 'concluida', 'mileage' => 10500])
            ->assertOk()
            ->assertJsonPath('data.status', 'concluida')
            ->assertJsonPath('data.completed_at', now()->toDateString());

        $vehicle->refresh();
        $this->assertSame('disponivel', $vehicle->status);
        $this->assertSame(10500, $vehicle->mileage);
    }

    public function test_veiculo_continua_em_manutencao_se_houver_outra_aberta(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id, 'status' => 'manutencao']);
        $first = Maintenance::factory()->create(['vehicle_id' => $vehicle->id, 'status' => 'em_andamento']);
        Maintenance::factory()->create(['vehicle_id' => $vehicle->id, 'status' => 'em_andamento']);

        $this->putJson("/api/v1/maintenances/{$first->id}", ['status' => 'concluida'])->assertOk();

        $this->assertSame('manutencao', $vehicle->fresh()->status);
    }

    public function test_valida_tipo_status_e_datas(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id]);

        $this->postJson('/api/v1/maintenances', [
            'vehicle_id' => $vehicle->id,
            'type' => 'outra',
            'description' => '',
            'scheduled_at' => '2026-12-10',
            'completed_at' => '2026-12-01',
            'cost' => -5,
            'status' => 'xpto',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['type', 'description', 'completed_at', 'cost', 'status'])
            ->assertJsonPath('errors.completed_at.0', 'A data de conclusão não pode ser anterior à data agendada.');
    }

    public function test_nao_registra_nem_ve_manutencao_de_veiculo_de_outra_frota(): void
    {
        $this->actingAsOwner();
        $foreignVehicle = Vehicle::factory()->create(['company_id' => $this->otherCompany()->id]);
        $foreign = Maintenance::factory()->create(['vehicle_id' => $foreignVehicle->id]);

        $this->postJson('/api/v1/maintenances', [
            'vehicle_id' => $foreignVehicle->id, 'type' => 'preventiva',
            'description' => 'Teste', 'scheduled_at' => now()->toDateString(),
        ])->assertStatus(422)->assertJsonValidationErrors('vehicle_id');

        $this->getJson('/api/v1/maintenances')->assertJsonCount(0, 'data');
        $this->getJson("/api/v1/maintenances/{$foreign->id}")->assertForbidden();
    }

    public function test_excluir_manutencao_em_andamento_libera_o_veiculo(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id, 'status' => 'manutencao']);
        $maintenance = Maintenance::factory()->create(['vehicle_id' => $vehicle->id, 'status' => 'em_andamento']);

        $this->deleteJson("/api/v1/maintenances/{$maintenance->id}")->assertOk();

        $this->assertSame('disponivel', $vehicle->fresh()->status);
    }

    public function test_concluir_antes_da_data_agendada_antecipa_o_agendamento(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id]);
        $maintenance = Maintenance::factory()->create([
            'vehicle_id' => $vehicle->id, 'status' => 'agendada',
            'scheduled_at' => now()->addDays(10)->toDateString(),
        ]);

        $this->putJson("/api/v1/maintenances/{$maintenance->id}", ['status' => 'concluida'])
            ->assertOk()
            ->assertJsonPath('data.completed_at', now()->toDateString())
            ->assertJsonPath('data.scheduled_at', now()->toDateString());
    }
}
