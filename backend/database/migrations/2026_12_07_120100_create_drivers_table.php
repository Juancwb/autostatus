<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('drivers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('cpf', 11);
            $table->string('cnh_number', 11);
            $table->string('cnh_category', 3);
            $table->date('cnh_expires_at');
            $table->string('phone', 20)->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();

            $table->unique(['company_id', 'cpf']);
        });

        Schema::table('vehicles', function (Blueprint $table) {
            $table->foreignId('driver_id')->nullable()->after('company_id')
                ->constrained('drivers')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $table->dropConstrainedForeignId('driver_id');
        });
        Schema::dropIfExists('drivers');
    }
};
