# Modelo de Dados e Dicionário de Dados — AutoStatus

- **SGBD:** PostgreSQL 16 (produção e Docker local). Nos testes automatizados, SQLite em memória.
- **Criação do banco:** *migrations* do Laravel em `backend/database/migrations` (o banco é versionado junto com o código).

## 1. Diagrama Entidade-Relacionamento

```mermaid
erDiagram
    USERS ||--o{ COMPANY_USER : "participa de"
    COMPANIES ||--o{ COMPANY_USER : "tem membros"
    USERS ||--o{ COMPANIES : "é dono de"
    COMPANIES ||--o{ VEHICLES : "possui"
    COMPANIES ||--o{ DRIVERS : "emprega"
    DRIVERS |o--o{ VEHICLES : "é responsável por"
    VEHICLES ||--o{ MAINTENANCES : "recebe"

    USERS {
        bigint id PK
        varchar name
        varchar email UK
        varchar password
        boolean is_admin
        timestamp created_at
    }
    COMPANIES {
        bigint id PK
        varchar name
        varchar document
        varchar phone
        varchar address
        varchar city
        varchar state
        bigint owner_id FK
    }
    COMPANY_USER {
        bigint id PK
        bigint company_id FK
        bigint user_id FK
        varchar role
    }
    VEHICLES {
        bigint id PK
        bigint company_id FK
        bigint driver_id FK
        varchar plate
        varchar brand
        varchar model
        smallint year
        varchar color
        varchar status
        int mileage
    }
    DRIVERS {
        bigint id PK
        bigint company_id FK
        varchar name
        varchar cpf
        varchar cnh_number
        varchar cnh_category
        date cnh_expires_at
        varchar phone
        boolean active
    }
    MAINTENANCES {
        bigint id PK
        bigint vehicle_id FK
        varchar type
        varchar description
        date scheduled_at
        date completed_at
        decimal cost
        int mileage
        int next_mileage
        varchar status
    }
```

## 2. Regras de integridade

| Regra | Como é garantida |
|---|---|
| Excluir uma empresa apaga seus veículos, motoristas e vínculos | FK `ON DELETE CASCADE` |
| Excluir um veículo apaga suas manutenções | FK `ON DELETE CASCADE` |
| Excluir um motorista **não** apaga o veículo: ele só fica sem motorista | FK `vehicles.driver_id ON DELETE SET NULL` |
| Placa única no sistema | índice + validação `unique` sobre a placa normalizada |
| CPF único dentro da mesma frota | índice único composto `(company_id, cpf)` |
| Usuário só acessa dados das empresas a que pertence | *Policies* do Laravel (camada de aplicação) |

## 3. Dicionário de Dados

Legenda: **PK** chave primária · **FK** chave estrangeira · **UK** única · **NN** obrigatório.

### users — usuários do sistema
| Campo | Tipo | Restrições | Domínio / Descrição |
|---|---|---|---|
| id | bigint | PK | Identificador |
| name | varchar(255) | NN | Nome completo |
| email | varchar(255) | NN, UK | E-mail de login, formato válido |
| password | varchar(255) | NN | Hash bcrypt. Na entrada: mín. 8 caracteres, com letras e números |
| is_admin | boolean | NN, padrão `false` | Administrador do sistema (vê todas as empresas) |
| email_verified_at | timestamp | — | Reservado para verificação de e-mail |
| remember_token | varchar(100) | — | Uso interno do Laravel |
| created_at / updated_at | timestamp | — | Auditoria |

### companies — empresas / frotas
| Campo | Tipo | Restrições | Domínio / Descrição |
|---|---|---|---|
| id | bigint | PK | Identificador |
| name | varchar(255) | NN | Razão social ou nome da frota |
| document | varchar(255) | — | CNPJ ou CPF (até 50 caracteres) |
| phone | varchar(255) | — | Telefone (até 50) |
| address | varchar(255) | — | Endereço |
| city | varchar(255) | — | Cidade (até 100) |
| state | varchar(255) | — | UF (2 letras, maiúsculas) |
| owner_id | bigint | NN, FK → users.id (cascade) | Dono da empresa; só ele pode excluí-la |
| created_at / updated_at | timestamp | — | Auditoria |

### company_user — vínculo usuário × empresa (N:N)
| Campo | Tipo | Restrições | Domínio / Descrição |
|---|---|---|---|
| id | bigint | PK | Identificador |
| company_id | bigint | NN, FK → companies.id (cascade) | Empresa |
| user_id | bigint | NN, FK → users.id (cascade) | Usuário |
| role | varchar(255) | NN, padrão `member` | `owner` · `admin` · `member`. Owner/admin podem editar a empresa |
| created_at / updated_at | timestamp | — | Auditoria |

### vehicles — veículos
| Campo | Tipo | Restrições | Domínio / Descrição |
|---|---|---|---|
| id | bigint | PK | Identificador |
| company_id | bigint | NN, FK → companies.id (cascade) | Frota dona do veículo |
| driver_id | bigint | FK → drivers.id (set null) | Motorista responsável: mesma frota, ativo e com CNH válida |
| plate | varchar(255) | NN, UK, índice | Sem hífen, maiúsculas. Formato antigo `AAA9999` ou Mercosul `AAA9A99` |
| brand | varchar(255) | NN | Marca (até 100) |
| model | varchar(255) | NN | Modelo (até 100) |
| year | year/smallint | NN | De 1950 até o ano atual + 1 |
| color | varchar(255) | — | Cor (até 50) |
| status | varchar(20) | NN, padrão `disponivel`, índice | `disponivel` · `em_uso` · `manutencao` · `inativo` |
| mileage | integer | NN, padrão 0 | Quilometragem atual, ≥ 0; nunca diminui |
| created_at / updated_at | timestamp | — | Auditoria |

### drivers — motoristas
| Campo | Tipo | Restrições | Domínio / Descrição |
|---|---|---|---|
| id | bigint | PK | Identificador |
| company_id | bigint | NN, FK → companies.id (cascade) | Frota do motorista |
| name | varchar(255) | NN | Nome completo, mín. 3 caracteres |
| cpf | varchar(11) | NN, UK por frota | 11 dígitos, dígitos verificadores válidos |
| cnh_number | varchar(11) | NN | 11 dígitos |
| cnh_category | varchar(3) | NN | `A` · `B` · `C` · `D` · `E` · `AB` · `AC` · `AD` · `AE` |
| cnh_expires_at | date | NN | Validade da CNH. Vencida → não pode ser vinculado a veículo |
| phone | varchar(20) | — | Somente dígitos, 10 ou 11 (DDD + número) |
| active | boolean | NN, padrão `true` | Motorista inativo não pode ser vinculado |
| created_at / updated_at | timestamp | — | Auditoria |

### maintenances — manutenções
| Campo | Tipo | Restrições | Domínio / Descrição |
|---|---|---|---|
| id | bigint | PK | Identificador |
| vehicle_id | bigint | NN, FK → vehicles.id (cascade) | Veículo atendido |
| type | varchar(20) | NN | `preventiva` · `corretiva` |
| description | varchar(500) | NN | Serviço realizado, 3 a 500 caracteres |
| scheduled_at | date | NN | Data agendada |
| completed_at | date | — | Data de conclusão, ≥ scheduled_at. Preenchida automaticamente ao concluir |
| cost | decimal(10,2) | NN, padrão 0 | Custo em R$, ≥ 0 |
| mileage | integer | — | Km no serviço. Ao concluir, atualiza o km do veículo se for maior |
| next_mileage | integer | — | Km do veículo em que o serviço deve ser repetido (ex.: próxima troca de óleo). Deve ser maior que o km do serviço. O sistema mostra quanto falta e alerta no Dashboard a partir de 1.000 km |
| status | varchar(20) | NN, padrão `agendada`, índice | `agendada` · `em_andamento` · `concluida` · `cancelada` |
| created_at / updated_at | timestamp | — | Auditoria |

### Tabelas de infraestrutura (Laravel)
`sessions` (sessões de login), `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, `password_reset_tokens`, `personal_access_tokens` e `migrations`. São criadas pelo framework e não guardam dados de negócio.

## 4. Regras de negócio ligadas aos dados

1. **Status do veículo × manutenção:** existindo manutenção `em_andamento`, o veículo fica `manutencao`. Ao concluir ou excluir a última manutenção em andamento, ele volta para `disponivel` (`app/Services/MaintenanceService.php`).
2. **Conclusão antecipada:** concluir antes da data agendada ajusta `scheduled_at` para a data de conclusão.
3. **Quilometragem:** só aumenta, tanto na edição do veículo quanto na conclusão de uma manutenção com km maior.
4. **Manutenção periódica por km:** o lembrete vale só para o registro mais recente de cada serviço (mesma descrição) em cada veículo. Se o serviço é registrado de novo, o lembrete anterior deixa de aparecer.
5. **Cadastro de usuário:** cria o usuário, uma empresa "Frota de {nome}" e o vínculo `owner` numa única transação.
