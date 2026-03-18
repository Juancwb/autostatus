<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Company;
use Illuminate\Support\Facades\Hash;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $admin = User::firstOrCreate([
            'email' => 'juancwb1@gmail.com'
        ], [
            'name' => 'Juan Carlo',
            'is_admin' => true,
            'password' => Hash::make('password'),
        ]);

        $company = Company::firstOrCreate([
            'owner_id' => $admin->id
        ], [
            'name' => 'Central Frota (Admin)',
        ]);

        $admin->companies()->syncWithoutDetaching([
            $company->id => ['role' => 'owner']
        ]);
    }
}
