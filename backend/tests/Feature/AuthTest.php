<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    /** Requisições vindas do front-end (domínio "stateful" do Sanctum). */
    private function spa(): static
    {
        return $this->withHeaders(['Origin' => 'http://localhost', 'Referer' => 'http://localhost/']);
    }

    public function test_cadastro_cria_usuario_com_frota_inicial_e_ja_autentica(): void
    {
        $response = $this->spa()->postJson('/api/v1/auth/register', [
            'name' => 'Maria Teste',
            'email' => 'maria@teste.com',
            'password' => 'senha1234',
            'password_confirmation' => 'senha1234',
        ]);

        $response->assertCreated()->assertJsonPath('data.user.email', 'maria@teste.com');

        $user = User::where('email', 'maria@teste.com')->first();
        $this->assertCount(1, $user->companies);
        $this->assertSame('Frota de Maria Teste', $user->companies->first()->name);
        $this->assertSame('owner', $user->companies->first()->pivot->role);
        $this->assertAuthenticatedAs($user, 'web');
    }

    public function test_cadastro_rejeita_senha_fraca_e_email_repetido(): void
    {
        User::factory()->create(['email' => 'repetido@teste.com']);

        $this->spa()->postJson('/api/v1/auth/register', [
            'name' => 'Fulano',
            'email' => 'repetido@teste.com',
            'password' => 'abcdefgh',
            'password_confirmation' => 'abcdefgh',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password'])
            ->assertJsonPath('errors.email.0', 'Este e-mail já está cadastrado.');
    }

    public function test_login_com_credenciais_corretas(): void
    {
        $user = User::factory()->create(['password' => 'senha1234']);

        $this->spa()->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'senha1234'])
            ->assertOk()
            ->assertJsonPath('data.user.id', $user->id);

        $this->assertAuthenticatedAs($user, 'web');
    }

    public function test_login_com_senha_errada_retorna_mensagem_em_portugues(): void
    {
        $user = User::factory()->create(['password' => 'senha1234']);

        $this->spa()->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'errada'])
            ->assertStatus(422)
            ->assertJsonPath('errors.email.0', 'Credenciais incorretas.');

        $this->assertGuest('web');
    }

    public function test_rotas_protegidas_exigem_autenticacao(): void
    {
        $this->getJson('/api/v1/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Sessão expirada ou usuário não autenticado.');

        $this->getJson('/api/v1/vehicles')->assertUnauthorized();
        $this->getJson('/api/v1/dashboard')->assertUnauthorized();
    }

    public function test_login_tem_limite_de_tentativas(): void
    {
        $user = User::factory()->create();

        for ($i = 0; $i < 6; $i++) {
            $this->spa()->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'x']);
        }

        $this->spa()->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'x'])
            ->assertStatus(429)
            ->assertJsonPath('message', 'Muitas tentativas. Aguarde um minuto e tente novamente.');
    }

    public function test_abrir_a_api_pelo_navegador_sem_login_retorna_401_e_nao_500(): void
    {
        // Navegação direta (sem cabeçalho Accept: application/json)
        $this->get('/api/v1/vehicles/1')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Sessão expirada ou usuário não autenticado.');
    }
}
