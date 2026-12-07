<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DriverResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'company_id' => $this->company_id,
            'name' => $this->name,
            'cpf' => $this->cpf,
            'cnh_number' => $this->cnh_number,
            'cnh_category' => $this->cnh_category,
            'cnh_expires_at' => $this->cnh_expires_at?->toDateString(),
            'cnh_expired' => $this->cnhExpired(),
            'phone' => $this->phone,
            'active' => (bool) $this->active,
            'company' => new CompanyResource($this->whenLoaded('company')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
