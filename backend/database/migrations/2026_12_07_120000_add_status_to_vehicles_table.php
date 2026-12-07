<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            // disponivel | em_uso | manutencao | inativo
            $table->string('status', 20)->default('disponivel')->after('color')->index();
            $table->unsignedInteger('mileage')->default(0)->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $table->dropColumn(['status', 'mileage']);
        });
    }
};
