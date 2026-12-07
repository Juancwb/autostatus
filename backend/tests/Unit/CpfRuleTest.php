<?php

namespace Tests\Unit;

use App\Rules\Cpf;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class CpfRuleTest extends TestCase
{
    #[DataProvider('validos')]
    public function test_aceita_cpf_valido(string $cpf): void
    {
        $this->assertTrue(Cpf::isValid($cpf));
    }

    #[DataProvider('invalidos')]
    public function test_rejeita_cpf_invalido(string $cpf): void
    {
        $this->assertFalse(Cpf::isValid($cpf));
    }

    public static function validos(): array
    {
        return [['52998224725'], ['529.982.247-25'], ['11144477735']];
    }

    public static function invalidos(): array
    {
        return [['12345678900'], ['11111111111'], ['123'], [''], ['529.982.247-26']];
    }
}
