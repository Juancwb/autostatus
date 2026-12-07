<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Vehicle extends Model
{
    use HasFactory;

    public const STATUS_AVAILABLE = 'disponivel';
    public const STATUS_IN_USE = 'em_uso';
    public const STATUS_MAINTENANCE = 'manutencao';
    public const STATUS_INACTIVE = 'inativo';

    public const STATUSES = [
        self::STATUS_AVAILABLE,
        self::STATUS_IN_USE,
        self::STATUS_MAINTENANCE,
        self::STATUS_INACTIVE,
    ];

    protected $fillable = [
        'company_id',
        'driver_id',
        'plate',
        'brand',
        'model',
        'year',
        'color',
        'status',
        'mileage',
    ];

    protected $attributes = [
        'status' => self::STATUS_AVAILABLE,
        'mileage' => 0,
    ];

    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'mileage' => 'integer',
        ];
    }

    /** Placa sempre em maiúsculas, sem hífen nem espaços (ABC1234 / ABC1D23). */
    public static function normalizePlate(?string $plate): string
    {
        return strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) $plate));
    }

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function driver()
    {
        return $this->belongsTo(Driver::class);
    }

    public function maintenances()
    {
        return $this->hasMany(Maintenance::class);
    }
}
