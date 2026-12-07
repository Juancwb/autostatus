<?php

namespace Tests\Feature;

use App\Models\Driver;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DriverTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'João da Silva',
            'cpf' => '529.982.247-25',
            'cnh_number' => '12345678901',
            'cnh_category' => 'd',
            'cnh_expires_at' => now()->addYear()->toDateString(),
            'phone' => '(11) 98765-4321',
        ], $overrides);
    }

    public function test_cadastra_motorista_gravando_apenas_digitos(): void
    {
        [, $company] = $this->actingAsOwner();

        $this->postJson('/api/v1/drivers', $this->payload())
            ->assertCreated()
            ->assertJsonPath('data.cpf', '52998224725')
            ->assertJsonPath('data.phone', '11987654321')
            ->assertJsonPath('data.cnh_category', 'D')
            ->assertJsonPath('data.cnh_expired', false)
            ->assertJsonPath('data.company_id', $company->id);
    }

    public function test_rejeita_cpf_invalido_e_campos_obrigatorios(): void
    {
        $this->actingAsOwner();

        $this->postJson('/api/v1/drivers', ['cpf' => '123.456.789-00', 'cnh_category' => 'Z'])
            ->assertStatus(422)
            ->assertJsonPath('errors.cpf.0', 'O CPF informado é inválido.')
            ->assertJsonPath('errors.cnh_category.0', 'Categoria da CNH inválida.')
            ->assertJsonValidationErrors(['name', 'cnh_number', 'cnh_expires_at']);
    }

    public function test_nao_permite_cpf_repetido_na_mesma_frota(): void
    {
        [, $company] = $this->actingAsOwner();
        Driver::factory()->create(['company_id' => $company->id, 'cpf' => '52998224725']);

        $this->postJson('/api/v1/drivers', $this->payload())
            ->assertStatus(422)
            ->assertJsonPath('errors.cpf.0', 'Já existe um motorista com este CPF nesta frota.');
    }

    public function test_lista_somente_motoristas_da_propria_frota(): void
    {
        [, $company] = $this->actingAsOwner();
        Driver::factory()->count(2)->create(['company_id' => $company->id]);
        Driver::factory()->create(['company_id' => $this->otherCompany()->id]);

        $this->getJson('/api/v1/drivers')->assertOk()->assertJsonCount(2, 'data');
    }

    public function test_marca_cnh_vencida(): void
    {
        [, $company] = $this->actingAsOwner();
        $driver = Driver::factory()->expiredCnh()->create(['company_id' => $company->id]);

        $this->getJson("/api/v1/drivers/{$driver->id}")->assertJsonPath('data.cnh_expired', true);
    }

    public function test_atualiza_e_bloqueia_motorista_de_outra_frota(): void
    {
        [, $company] = $this->actingAsOwner();
        $mine = Driver::factory()->create(['company_id' => $company->id]);
        $foreign = Driver::factory()->create(['company_id' => $this->otherCompany()->id]);

        $this->putJson("/api/v1/drivers/{$mine->id}", ['active' => false])->assertOk()->assertJsonPath('data.active', false);
        $this->putJson("/api/v1/drivers/{$foreign->id}", ['active' => false])->assertForbidden();
    }

    public function test_excluir_motorista_desvincula_dos_veiculos(): void
    {
        [, $company] = $this->actingAsOwner();
        $driver = Driver::factory()->create(['company_id' => $company->id]);
        $vehicle = Vehicle::factory()->create(['company_id' => $company->id, 'driver_id' => $driver->id]);

        $this->deleteJson("/api/v1/drivers/{$driver->id}")->assertOk();

        $this->assertNull($vehicle->fresh()->driver_id);
    }
}
