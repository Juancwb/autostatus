<?php

namespace Database\Seeders;

use App\Models\Company;
use App\Models\Driver;
use App\Models\Maintenance;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Dados de demonstração. Conta de acesso:
     *   demo@autostatus.com / autostatus123
     */
    public function run(): void
    {
        $this->seedAdmin();

        $user = User::firstOrCreate(['email' => 'demo@autostatus.com'], [
            'name' => 'Usuário Demonstração',
            'password' => Hash::make('autostatus123'),
        ]);

        $company = Company::firstOrCreate(['owner_id' => $user->id], [
            'name' => 'Transportes Demonstração LTDA',
            'city' => 'São Paulo',
            'state' => 'SP',
        ]);
        $user->companies()->syncWithoutDetaching([$company->id => ['role' => 'owner']]);

        if ($company->vehicles()->exists()) {
            return;
        }

        $ana = Driver::create([
            'company_id' => $company->id, 'name' => 'Ana Souza', 'cpf' => '52998224725',
            'cnh_number' => '12345678901', 'cnh_category' => 'D',
            'cnh_expires_at' => now()->addYears(3), 'phone' => '11987654321',
        ]);
        Driver::create([
            'company_id' => $company->id, 'name' => 'Carlos Lima', 'cpf' => '11144477735',
            'cnh_number' => '10987654321', 'cnh_category' => 'B',
            'cnh_expires_at' => now()->addDays(20), 'phone' => '11912345678',
        ]);
        // CNH vencida: exemplo para o alerta do Dashboard.
        Driver::create([
            'company_id' => $company->id, 'name' => 'Roberto Almeida', 'cpf' => '39053344705',
            'cnh_number' => '98765432109', 'cnh_category' => 'C',
            'cnh_expires_at' => now()->subMonths(2), 'phone' => '11955554444',
        ]);

        $strada = Vehicle::create([
            'company_id' => $company->id, 'driver_id' => $ana->id, 'plate' => 'BRA2E19',
            'brand' => 'Fiat', 'model' => 'Strada', 'year' => 2023, 'color' => 'Branco',
            'status' => 'em_uso', 'mileage' => 18500,
        ]);
        $master = Vehicle::create([
            'company_id' => $company->id, 'plate' => 'FRT4521', 'brand' => 'Renault',
            'model' => 'Master', 'year' => 2020, 'color' => 'Prata',
            'status' => 'manutencao', 'mileage' => 96300,
        ]);
        Vehicle::create([
            'company_id' => $company->id, 'plate' => 'QWE1A23', 'brand' => 'Volkswagen',
            'model' => 'Saveiro', 'year' => 2022, 'color' => 'Preto', 'mileage' => 42000,
        ]);

        Maintenance::create([
            'vehicle_id' => $master->id, 'type' => 'corretiva', 'description' => 'Substituição da embreagem',
            'scheduled_at' => now()->subDays(2), 'cost' => 2400, 'status' => 'em_andamento',
        ]);
        Maintenance::create([
            'vehicle_id' => $strada->id, 'type' => 'preventiva', 'description' => 'Revisão dos 20.000 km',
            'scheduled_at' => now()->addDays(10), 'cost' => 650, 'status' => 'agendada',
        ]);
        Maintenance::create([
            'vehicle_id' => $strada->id, 'type' => 'preventiva', 'description' => 'Troca de óleo e filtros',
            'scheduled_at' => now()->subDays(15), 'completed_at' => now()->startOfMonth(),
            'cost' => 380, 'mileage' => 15000, 'next_mileage' => 19000, 'status' => 'concluida',
        ]);
    }

    /**
     * Usuário master (administrador do sistema), criado só se as variáveis
     * ADMIN_EMAIL e ADMIN_PASSWORD estiverem definidas no ambiente.
     * A senha nunca fica no código-fonte.
     */
    private function seedAdmin(): void
    {
        $email = config('app.admin.email');
        $password = config('app.admin.password');

        if (! $email || ! $password) {
            return;
        }

        $admin = User::firstOrNew(['email' => $email]);
        $admin->name = $admin->name ?: config('app.admin.name');
        $admin->password = Hash::make($password);
        $admin->forceFill(['is_admin' => true])->save();

        $company = Company::firstOrCreate(['owner_id' => $admin->id], ['name' => 'Central AutoStatus (Admin)']);
        $admin->companies()->syncWithoutDetaching([$company->id => ['role' => 'owner']]);
    }
}
