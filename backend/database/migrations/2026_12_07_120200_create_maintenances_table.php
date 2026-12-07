<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('maintenances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_id')->constrained()->cascadeOnDelete();
            $table->string('type', 20);              // preventiva | corretiva
            $table->string('description', 500);
            $table->date('scheduled_at');
            $table->date('completed_at')->nullable();
            $table->decimal('cost', 10, 2)->default(0);
            $table->unsignedInteger('mileage')->nullable();
            $table->string('status', 20)->default('agendada')->index(); // agendada | em_andamento | concluida | cancelada
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('maintenances');
    }
};
