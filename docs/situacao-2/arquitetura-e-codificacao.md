# Arquitetura e Codificação — AutoStatus

| Item | Escolha |
|---|---|
| Linguagem do back-end | PHP 8.3 |
| Framework | Laravel 12 (padrão **MVC**) |
| Front-end | React 19 + TypeScript, com Vite |
| Banco de dados | PostgreSQL 16 |
| Hospedagem | Render (serviço web Docker + PostgreSQL gerenciado) |
| Plataforma | Web (desktop e celular) |
| Modo de codificação | Tradicional |
| Testes | PHPUnit (46 testes) + GitHub Actions |

## 1. Visão geral

```mermaid
flowchart LR
    U[Usuário<br/>navegador] -->|HTTPS| N[Nginx]
    N -->|/ , /vehicles ...| V[View<br/>React SPA]
    V -->|JSON /api/v1| R[Router<br/>routes/api.php]
    R --> M1[Middleware<br/>sessão · CSRF · auth · throttle]
    M1 --> C[Controller]
    C -->|autoriza| P[Policy]
    C -->|regra de negócio| S[Service]
    C <--> MO[Model<br/>Eloquent]
    S <--> MO
    MO <--> DB[(PostgreSQL)]
    C -->|Resource JSON| V
```

Front-end e API ficam **no mesmo domínio**. Assim a sessão é um cookie HttpOnly (o JavaScript não lê o segredo) e a proteção CSRF fica ativa.

## 2. Como o MVC foi aplicado

| Camada | Onde fica | Responsabilidade |
|---|---|---|
| **Model** | `backend/app/Models` (`User`, `Company`, `Vehicle`, `Driver`, `Maintenance`) | Representar as entidades, relacionamentos, conversão de tipos e constantes de domínio (status, categorias) |
| **Controller** | `backend/app/Http/Controllers/Api/V1` | Receber a requisição, validar os dados, verificar a permissão e devolver a resposta |
| **View** | `frontend/src/pages` e `frontend/src/components` | Telas em React que consomem a API. `app/Http/Resources` define o formato JSON entregue à View |
| Apoio | `app/Policies` | Quem pode ver/editar/excluir cada registro (isolamento entre frotas) |
| Apoio | `app/Services/MaintenanceService.php` | Regra de negócio que envolve mais de uma entidade (manutenção ↔ status do veículo) |
| Apoio | `app/Rules/Cpf.php` | Validação reutilizável de CPF |
| Apoio | `bootstrap/app.php` | Tratamento central de erros: respostas JSON em português |

## 3. Diagrama de classes (domínio)

```mermaid
classDiagram
    class User {
        +int id
        +string name
        +string email
        +bool is_admin
        +companies() Company[]
        +companyIds() int[]
        +belongsToCompany(id) bool
    }
    class Company {
        +int id
        +string name
        +string document
        +string city
        +string state
        +owner() User
        +users() User[]
        +vehicles() Vehicle[]
        +drivers() Driver[]
    }
    class Vehicle {
        +int id
        +string plate
        +string brand
        +string model
        +int year
        +string status
        +int mileage
        +normalizePlate(plate)$ string
        +company() Company
        +driver() Driver
        +maintenances() Maintenance[]
    }
    class Driver {
        +int id
        +string name
        +string cpf
        +string cnh_category
        +date cnh_expires_at
        +bool active
        +cnhExpired() bool
        +company() Company
        +vehicles() Vehicle[]
    }
    class Maintenance {
        +int id
        +string type
        +string description
        +date scheduled_at
        +date completed_at
        +decimal cost
        +string status
        +vehicle() Vehicle
    }
    class MaintenanceService {
        +save(Maintenance, data) Maintenance
        +delete(Maintenance)
        +syncVehicle(Vehicle, Maintenance)
    }

    User "1..*" -- "0..*" Company : membro (role)
    User "1" -- "0..*" Company : dono
    Company "1" *-- "0..*" Vehicle
    Company "1" *-- "0..*" Driver
    Driver "0..1" -- "0..*" Vehicle : responsável
    Vehicle "1" *-- "0..*" Maintenance
    MaintenanceService ..> Maintenance
    MaintenanceService ..> Vehicle
```

## 4. Diagrama de sequência — concluir manutenção

```mermaid
sequenceDiagram
    actor G as Gestor
    participant V as View (Maintenances.tsx)
    participant C as MaintenanceController
    participant P as MaintenancePolicy
    participant S as MaintenanceService
    participant DB as PostgreSQL

    G->>V: clica em "Concluir" e confirma
    V->>C: PUT /api/v1/maintenances/{id} {status: concluida}
    C->>P: update(user, maintenance)?
    P-->>C: permitido (mesma frota)
    C->>C: valida os dados
    C->>S: save(maintenance, dados)
    S->>DB: BEGIN; grava concluída + data
    S->>DB: atualiza km e status do veículo
    S->>DB: COMMIT
    S-->>C: manutenção atualizada
    C-->>V: 200 + JSON (MaintenanceResource)
    V-->>G: aviso "Manutenção concluída."
```

## 5. Endpoints da API (`/api/v1`)

| Método | Rota | Descrição | Auth |
|---|---|---|---|
| GET | `/health` | Verificação de saúde | — |
| POST | `/auth/register` | Cadastro (limite 6/min) | — |
| POST | `/auth/login` | Login (limite 6/min) | — |
| POST | `/auth/logout` | Sair | — |
| GET | `/auth/me` | Usuário logado | ✔ |
| GET | `/dashboard` | Indicadores da frota | ✔ |
| GET/POST | `/companies` | Listar / criar empresas | ✔ |
| GET/PUT/DELETE | `/companies/{id}` | Ver / editar / excluir | ✔ |
| GET/POST | `/vehicles` | Listar (filtros `status`, `search`) / criar | ✔ |
| GET/PUT/DELETE | `/vehicles/{id}` | Ver / editar / excluir | ✔ |
| GET/POST | `/drivers` | Listar (`search`) / criar | ✔ |
| GET/PUT/DELETE | `/drivers/{id}` | Ver / editar / excluir | ✔ |
| GET/POST | `/maintenances` | Listar (`vehicle_id`, `status`) / criar | ✔ |
| GET/PUT/DELETE | `/maintenances/{id}` | Ver / editar / excluir | ✔ |

## 6. Tratamento de erros

| Situação | HTTP | Mensagem |
|---|---|---|
| Dados inválidos | 422 | "Os dados informados são inválidos." + erro por campo |
| Sem login / sessão expirada | 401 | "Sessão expirada ou usuário não autenticado." |
| Sem permissão (outra frota) | 403 | "Você não tem permissão para realizar esta ação." |
| Registro inexistente | 404 | "Registro não encontrado." |
| Token CSRF ausente/expirado | 419 | "Sua sessão expirou. Recarregue a página e tente novamente." |
| Muitas tentativas | 429 | "Muitas tentativas. Aguarde um minuto e tente novamente." |
| Erro inesperado | 500 | "Erro interno no servidor. Tente novamente mais tarde." (sem detalhes técnicos) |

No front-end (`src/lib/api.ts`), essas respostas viram um aviso na tela e o campo com problema fica destacado em vermelho.

## 7. Como executar

```bash
docker compose up -d
docker exec autostatus-php composer install
docker exec autostatus-php cp .env.example .env
docker exec autostatus-php php artisan key:generate
docker exec autostatus-php php artisan migrate --seed
# acessar http://localhost  (demo@autostatus.com / autostatus123)
docker exec autostatus-php php artisan test
```
