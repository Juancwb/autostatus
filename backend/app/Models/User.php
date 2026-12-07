<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
        ];
    }

    /** IDs das empresas às quais o usuário está vinculado. */
    public function companyIds(): \Illuminate\Support\Collection
    {
        return $this->companies()->pluck('companies.id');
    }

    public function belongsToCompany(?int $companyId): bool
    {
        return $companyId !== null && $this->companies()->where('companies.id', $companyId)->exists();
    }

    public function companies()
    {
        return $this->belongsToMany(Company::class)
                    ->withPivot('role')
                    ->withTimestamps();
    }
}
