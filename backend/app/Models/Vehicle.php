<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Vehicle extends Model
{
    protected $fillable = [
        'company_id',
        'plate',
        'brand',
        'model',
        'year',
        'color',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }
}
