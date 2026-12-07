<?php

namespace Tests\Feature;

use App\Models\Driver;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class VehicleTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'plate' => 'abc-1d23',
            'brand' => 'Fiat',
            'model' => 'Strada',
            'year' => 2023,
            'color' => 'Branco',
            'mileage' => 1000,
        ], $overrides);
    }

    public function test_cadastra_veiculo_normalizando_a_placa(): void
    {
        [, $company] = $this->actingAsOwner();

        $this->postJson('/api/v1/vehicles', $this->payload())
            ->assertCreated()
            ->assertJsonPath('data.plate', 'ABC1D23')
            ->assertJsonPath('data.status', 'disponivel')
            ->assertJsonPath('data.company_id', $company->id);

        $this->assertDatabaseHas('vehicles', ['plate' => 'ABC1D23', 'company_id' => $company->id]);
    }

    public function test_valida_campos_obrigatorios_e_formato_da_placa(): void
    {
        $this->actingAsOwner();

        $this->postJson('/api/v1/vehicles', ['plate' => '12', 'year' => 1800])
            ->assertStatus(422)
            ->assertJsonPath('message', 'Os dados informados são inválidos.')
            ->assertJsonPath('errors.plate.0', 'Placa inválida. Use o formato ABC1234 ou ABC1D23.')
            ->assertJsonValidationErrors(['brand', 'model', 'year']);
    }

    public function test_nao_permite_placa_duplicada_mesmo_com_formato_diferente(): void
    {
        [, $company] = $this->actingAsOwner();
        Vehicle::factory()->create(['company_id' => $company->id, 'plate' => 'ABC1234']);

        $this->postJson('/api/v1/vehicles', $this->payload(['plate' => 'abc-1234']))
            ->assertStatus(422)
            ->assertJsonPath('errors.plate.0', 'Já existe um veículo cadastrado com esta placa.');
    }

    public function test_empresa_inexistente_retorna_422_e_nao_erro_500(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        Sanctum::actingAs($admin);

        $this->postJson('/api/v1/vehicles', $this->payload(['company_id' => 999]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('company_id');

        // Admin sem empresa e sem informar company_id
        $this->postJson('/api/v1/vehicles', $this->payload())
            ->assertStatus(422)
            ->assertJsonValidationErrors('company_id');
    }

    public function test_nao_cadastra_veiculo_em_frota_de_outro_usuario(): void
    {
        $this->actingAsOwner();
        $other = $this->otherCompany();

        $this->postJson('/api/v1/vehicles', $this->payload(['company_id' => $other->id]))
            ->assertStatus(422)
            ->assertJsonPath('errors.company_id.0', 'Você não tem permissão para cadastrar veículos nesta frota.');
    }

    public function test_lista_apenas_veiculos_das_proprias_empresas_e_filtra(): void
    {
        [, $company] = $this->actingAsOwner();
        Vehicle::factory()->create(['company_id' => $company->id, 'plate' => 'AAA1111', 'status' => 'disponivel']);
        Vehicle::factory()->create(['company_id' => $company->id, 'plate' => 'BBB2222', 'status' => 'manutencao']);
        Vehicle::factory()->create(['company_id' => $this->otherCompany()->id, 'plate' => 'ZZZ9999']);

        $this->getJson('/api/v1/vehicles')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/vehicles?status=manutencao')->assertJsonCount(1, 'data')->assertJsonPath('data.0.plate', 'BBB2222');
        $this->getJson('/api/v1/vehicles?search=aaa')->assertJsonCount(1, 'data')->assertJsonPath('data.0.plate', 'AAA1111');
    }

    public function test_bloqueia_acesso_a_veiculo_de_outra_empresa(): void
    {
        $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $this->otherCompany()->id]);

        $this->getJson("/api/v1/vehicles/{$vehicle->id}")
            ->assertForbidden()
            ->assertJsonPath('message', 'Você não tem permissão para realizar esta ação.');
        $this->putJson("/api/v1/vehicles/{$vehicle->id}", ['brand' => 'X'])->assertForbidden();
        $this->deleteJson("/api/v1/vehicles/{$vehicle->id}")->assertForbidden();
        $this->assertDatabaseHas('vehicles', ['id' => $vehicle->id]);
    }

    public function test_veiculo_inexistente_retorna_404_amigavel(): void
    {
        $this->actingAsOwner();

        $this->getJson('/api/v1/vehicles/12345')
            ->assertNotFound()
            ->assertJsonPath('message', 'Registro não encontrado.');
    }

    public function test_atualiza_status_motorista_e_quilometragem(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id, 'mileage' => 5000]);
        $driver = Driver::factory()->create(['company_id' => $company->id]);

        $this->putJson("/api/v1/vehicles/{$vehicle->id}", [
            'status' => 'em_uso', 'driver_id' => $driver->id, 'mileage' => 5200,
        ])->assertOk()
            ->assertJsonPath('data.status', 'em_uso')
            ->assertJsonPath('data.driver.id', $driver->id)
            ->assertJsonPath('data.mileage', 5200);
    }

    public function test_nao_permite_reduzir_quilometragem(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id, 'mileage' => 5000]);

        $this->putJson("/api/v1/vehicles/{$vehicle->id}", ['mileage' => 4000])
            ->assertStatus(422)
            ->assertJsonValidationErrors('mileage');
    }

    public function test_nao_vincula_motorista_com_cnh_vencida_inativo_ou_de_outra_frota(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id]);

        $expired = Driver::factory()->expiredCnh()->create(['company_id' => $company->id]);
        $inactive = Driver::factory()->create(['company_id' => $company->id, 'active' => false]);
        $foreign = Driver::factory()->create(['company_id' => $this->otherCompany()->id]);

        $this->putJson("/api/v1/vehicles/{$vehicle->id}", ['driver_id' => $expired->id])
            ->assertStatus(422)->assertJsonPath('errors.driver_id.0', 'A CNH do motorista está vencida.');
        $this->putJson("/api/v1/vehicles/{$vehicle->id}", ['driver_id' => $inactive->id])
            ->assertStatus(422)->assertJsonPath('errors.driver_id.0', 'O motorista está inativo.');
        $this->putJson("/api/v1/vehicles/{$vehicle->id}", ['driver_id' => $foreign->id])
            ->assertStatus(422)->assertJsonPath('errors.driver_id.0', 'O motorista não pertence a esta frota.');
    }

    public function test_exclui_veiculo(): void
    {
        [, $company] = $this->actingAsOwner();
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id]);

        $this->deleteJson("/api/v1/vehicles/{$vehicle->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Veículo excluído com sucesso.');
        $this->assertDatabaseMissing('vehicles', ['id' => $vehicle->id]);
    }
}
