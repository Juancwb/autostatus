<?php

namespace Tests\Unit;

use App\Models\Vehicle;
use PHPUnit\Framework\TestCase;

class VehiclePlateTest extends TestCase
{
    public function test_normaliza_placa_removendo_hifen_espacos_e_minusculas(): void
    {
        $this->assertSame('ABC1234', Vehicle::normalizePlate('abc-1234'));
        $this->assertSame('BRA2E19', Vehicle::normalizePlate(' bra 2e19 '));
        $this->assertSame('', Vehicle::normalizePlate(null));
    }
}
