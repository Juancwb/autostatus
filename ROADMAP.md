# AutoStatus - Roteiro de Melhorias e Segurança

Este documento consolida o progresso das melhorias de segurança e o planejamento para evoluções futuras da arquitetura AutoStatus.

## ✅ Concluído (Fase 1: Estabilização e Proteção Base)

### 1. Autenticação via Cookies HttpOnly (Proteção contra XSS)
- **O que foi feito:** Migramos de Bearer Tokens no `localStorage` para Cookies de Sessão seguros.
- **Impacto:** O JavaScript do frontend não tem mais acesso ao segredo de autenticação, mitigando roubo de sessão via ataques XSS.
- **Configuração:** Implementado via Laravel Sanctum com middleware `EnsureFrontendRequestsAreStateful`.

### 2. Controle de Expiração de Sessão
- **O que foi feito:** Configurada a expiração de tokens/sessão para 1440 minutos (24 horas) em `config/sanctum.php`.
- **Impacto:** Sessões não são mais perpétuas, reduzindo a janela de oportunidade para uso de sessões abandonadas.

### 3. Rate Limiting (Proteção contra Brute Force)
- **O que foi feito:** Implementado middleware `throttle:6,1` nas rotas de Login e Registro.
- **Impacto:** Limita tentativas de ataque de força bruta e criação de contas em massa por bots.

---

## 🛡️ Segurança (Próximas Etapas)

### 1. Fortalecimento da Política de Senhas (Alta Prioridade)
Atualmente, o sistema exige apenas o mínimo de 8 caracteres.
- **Ação:** No `AuthController`, utilizar a classe `Password` do Laravel para exigir:
  - Letras maiúsculas e minúsculas.
  - Números e caracteres especiais.
  - Verificação de senhas vazadas (`uncompromised`).

### 2. Unificação de Domínios via Proxy Reverso (Arquitetura)
Para reativar a proteção CSRF completa sem erros de "mismatch" entre portas diferentes (80 vs 5173).
- **Ação:** Configurar o Nginx no Docker para servir tanto o Frontend quanto o Backend sob o mesmo domínio/porta (ex: `/` para React e `/api` para Laravel).
- **Vantagem:** Permite reativar `ValidateCsrfTokens` na API, elevando o sistema ao padrão bancário de segurança.

### 3. Habilidades de Token (Sanctum Abilities)
- **Ação:** Implementar privilégios refinados (ex: `view-only`, `fleet-manager`, `admin`).
- **Vantagem:** Mesmo se uma conta for comprometida, o impacto é limitado ao nível de acesso definido.

---

## 🏗️ Engenharia e Manutenção

### 1. Interceptores de Resposta (Frontend)
- **Ação:** Aprimorar `src/lib/api.ts` para capturar erros específicos (403 Forbidden, 429 Too Many Requests) e fornecer feedback visual padronizado ao usuário.

### 2. Logs de Auditoria de Frota
- **Ação:** Criar um sistema de logs para registrar alterações críticas:
  - Quem excluiu um veículo.
  - Alterações em dados fiscais de empresas.

### 3. Revogação de Sessões em Troca de Senha
- **Ação:** Ao alterar a senha, invocar `$user->tokens()->delete()` e invalidar a sessão atual para forçar logout em todos os dispositivos.

---
*Atualizado em: 18 de Março de 2026*
