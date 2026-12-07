<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Manutenção periódica por quilometragem (sugestão de usuário, DF-U07):
 * guarda em que km do veículo o serviço deve ser repetido (ex.: próxima troca de óleo).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('maintenances', function (Blueprint $table) {
            $table->unsignedInteger('next_mileage')->nullable()->after('mileage');
        });
    }

    public function down(): void
    {
        Schema::table('maintenances', function (Blueprint $table) {
            $table->dropColumn('next_mileage');
        });
    }
};
