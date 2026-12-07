<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MaintenanceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'vehicle_id' => $this->vehicle_id,
            'type' => $this->type,
            'description' => $this->description,
            'scheduled_at' => $this->scheduled_at?->toDateString(),
            'completed_at' => $this->completed_at?->toDateString(),
            'cost' => (float) $this->cost,
            'mileage' => $this->mileage,
            'next_mileage' => $this->next_mileage,
            'remaining_km' => $this->relationLoaded('vehicle') ? $this->remainingKm() : null,
            'status' => $this->status,
            'vehicle' => new VehicleResource($this->whenLoaded('vehicle')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
