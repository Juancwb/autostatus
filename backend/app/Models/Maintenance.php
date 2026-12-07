<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Maintenance extends Model
{
    use HasFactory;

    public const TYPES = ['preventiva', 'corretiva'];

    public const STATUS_SCHEDULED = 'agendada';
    public const STATUS_IN_PROGRESS = 'em_andamento';
    public const STATUS_DONE = 'concluida';
    public const STATUS_CANCELED = 'cancelada';

    public const STATUSES = [
        self::STATUS_SCHEDULED,
        self::STATUS_IN_PROGRESS,
        self::STATUS_DONE,
        self::STATUS_CANCELED,
    ];

    protected $fillable = [
        'vehicle_id',
        'type',
        'description',
        'scheduled_at',
        'completed_at',
        'cost',
        'mileage',
        'next_mileage',
        'status',
    ];

    protected $attributes = [
        'status' => self::STATUS_SCHEDULED,
        'cost' => 0,
    ];

    protected function casts(): array
    {
        return [
            'scheduled_at' => 'date',
            'completed_at' => 'date',
            'cost' => 'decimal:2',
            'mileage' => 'integer',
            'next_mileage' => 'integer',
        ];
    }

    /** Quantos km faltam para repetir o serviço (negativo = já passou do ponto). */
    public function remainingKm(): ?int
    {
        if ($this->next_mileage === null || ! $this->vehicle) {
            return null;
        }

        return $this->next_mileage - (int) $this->vehicle->mileage;
    }

    public function vehicle()
    {
        return $this->belongsTo(Vehicle::class);
    }
}
