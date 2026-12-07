<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Driver extends Model
{
    use HasFactory;

    public const CNH_CATEGORIES = ['A', 'B', 'C', 'D', 'E', 'AB', 'AC', 'AD', 'AE'];

    protected $fillable = [
        'company_id',
        'name',
        'cpf',
        'cnh_number',
        'cnh_category',
        'cnh_expires_at',
        'phone',
        'active',
    ];

    protected function casts(): array
    {
        return [
            'cnh_expires_at' => 'date',
            'active' => 'boolean',
        ];
    }

    public function cnhExpired(): bool
    {
        return $this->cnh_expires_at->isPast() && ! $this->cnh_expires_at->isToday();
    }

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function vehicles()
    {
        return $this->hasMany(Vehicle::class);
    }
}
