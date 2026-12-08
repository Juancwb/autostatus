# AutoStatus — Controle de Frotas

Sistema web para controle de frotas: veículos, motoristas e manutenções, com o status de cada veículo atualizado automaticamente e um painel de indicadores.

**Projeto Integrador Transdisciplinar em Engenharia de Software II**

- **Sistema no ar:** https://autostatus-mzs6.onrender.com
- **Vídeo de apresentação:** https://www.youtube.com/watch?v=x4Ekmz5rkz8
  - Conta de demonstração: `demo@autostatus.com` / `autostatus123`
  - O servidor gratuito "dorme" quando fica parado: a primeira abertura pode levar até 1 minuto.
- **Back-end:** PHP 8.3 · Laravel 12 (MVC) · **Banco:** PostgreSQL 16
- **Front-end:** React 19 + TypeScript (Vite)
- **Hospedagem:** Render (Docker) · **Modo de codificação:** tradicional
- **Testes:** 48 testes automatizados (PHPUnit), executados no GitHub Actions a cada push

## Documentação

| Situação-problema | Conteúdo |
|---|---|
| [Situação 1](docs/situacao-1/escopo-e-requisitos.md) | Problema, escopo revisado, requisitos, regras de negócio, casos de uso e telas (IHC) |
| [Situação 2 — arquitetura](docs/situacao-2/arquitetura-e-codificacao.md) | MVC, diagrama de classes, diagrama de sequência, endpoints, tratamento de erros |
| [Situação 2 — dados](docs/situacao-2/modelo-de-dados.md) | Diagrama ER, regras de integridade e dicionário de dados |
| [Situação 3 — roteiro](docs/situacao-3/roteiro-de-testes.md) | 22 casos de teste de aceitação |
| [Situação 3 — personas](docs/situacao-3/testes-exploratorios-personas.md) | Testes exploratórios feitos pelo desenvolvedor |
| [Situação 3 — colegas](docs/situacao-3/testes-com-usuarios.md) | Testes com 5 colegas (validação por pares) |
| [Situação 3 — laudo](docs/situacao-3/laudo-de-qualidade.md) | Laudo de qualidade: defeitos, correções e evidências |

## Estrutura

```
backend/    Laravel (API, Models, Controllers, Policies, Services, testes)
frontend/   React (telas)
docker/     Nginx e PHP para desenvolvimento
docs/       Documentação por situação-problema
Dockerfile  Imagem de produção (front + back)
render.yaml Configuração da hospedagem
```

## Executar localmente

```bash
docker compose up -d
docker exec autostatus-php composer install
docker exec autostatus-php cp .env.example .env
docker exec autostatus-php php artisan key:generate
docker exec autostatus-php php artisan migrate --seed
```

Acesse http://localhost. Para rodar os testes:

```bash
docker exec autostatus-php php artisan test
```
