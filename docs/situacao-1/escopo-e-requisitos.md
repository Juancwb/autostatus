# Situação 1 — Escopo, Requisitos e Modelagem (revisados)

## 1. Problema

Pequenas e médias empresas com frota própria (transportadoras, prestadoras de serviço, distribuidoras) costumam controlar veículos, motoristas e manutenções em planilhas ou cadernos. Os problemas mais comuns são:

- não saber, na hora, quais veículos estão disponíveis, em uso ou parados na oficina;
- motoristas dirigindo com a CNH vencida sem ninguém perceber;
- manutenções preventivas esquecidas, que viram corretivas mais caras;
- nenhuma visão do quanto se gasta com manutenção por mês.

## 2. Solução proposta — AutoStatus

Sistema web para **controle de frotas**, em que cada empresa vê apenas os próprios dados. Ele mostra o **status** de cada veículo em tempo real (daí o nome) e alerta sobre o que precisa de atenção.

### Escopo (incluído nesta versão)
- Cadastro e login de usuários; cada usuário ganha uma frota inicial.
- Gestão de empresas/frotas.
- Gestão de veículos, com status, quilometragem e motorista responsável.
- Gestão de motoristas, com controle da validade da CNH.
- Gestão de manutenções preventivas e corretivas, que atualizam o status do veículo automaticamente, com lembrete de manutenção periódica por km.
- Painel (dashboard) com indicadores.
- Usuário administrador do sistema, que enxerga todas as frotas.

### Fora do escopo (próximas versões)
- Recuperação de senha por e-mail.
- Convite de outros usuários para uma frota (o banco já prevê os papéis).
- Controle de abastecimento e de viagens.
- Aplicativo mobile nativo (o sistema web é responsivo).
- Plano de manutenção do fabricante com IA e cadastro de tipos de serviço (ver [Roadmap](#6-roadmap-próximas-versões)).

### Alterações em relação ao planejamento da PIT I (melhoria contínua)
| Antes | Depois | Motivo |
|---|---|---|
| Só cadastro de veículos | Veículos + motoristas + manutenções | Sem motorista e sem manutenção, o "status" da frota não tinha significado |
| Status digitado manualmente | Status atualizado pela manutenção | Evita o erro humano de esquecer de mudar o status |
| Token salvo no navegador | Sessão em cookie HttpOnly + CSRF | Segurança contra roubo de sessão (XSS) |
| Mensagens técnicas | Mensagens em português e campo destacado | IHC: "boa mensagem, bom tratamento" |

## 3. Requisitos

### Funcionais
| ID | Requisito |
|---|---|
| RF01 | O sistema deve permitir que um visitante crie uma conta com nome, e-mail e senha. |
| RF02 | O sistema deve autenticar o usuário por e-mail e senha e permitir que ele saia. |
| RF03 | Ao criar a conta, o sistema deve criar automaticamente uma frota da qual o usuário é dono. |
| RF04 | O usuário deve poder cadastrar, listar, editar e excluir empresas/frotas. |
| RF05 | O usuário deve poder cadastrar, listar, buscar, filtrar por status, editar e excluir veículos. |
| RF06 | O usuário deve poder cadastrar, listar, buscar, editar e excluir motoristas. |
| RF07 | O usuário deve poder vincular um motorista responsável a um veículo. |
| RF08 | O usuário deve poder registrar, listar, filtrar, editar, concluir e excluir manutenções. |
| RF09 | O sistema deve mudar o status do veículo para "Em manutenção" quando houver manutenção em andamento e liberá-lo quando ela for concluída. |
| RF10 | O sistema deve exibir um painel com total de veículos por status, motoristas ativos, CNHs vencendo/vencidas, manutenções abertas, gasto do mês, próximas manutenções e manutenções por quilometragem próximas do vencimento. |
| RF11 | O administrador do sistema deve visualizar e gerenciar os dados de todas as frotas. |
| RF12 | O usuário deve poder informar em que km uma manutenção deve ser repetida (ex.: troca de óleo), e o sistema deve mostrar quantos km faltam. *(Incluído após os testes com usuários: DF-U07.)* |

### Não funcionais
| ID | Categoria | Requisito |
|---|---|---|
| RNF01 | Segurança | Cada usuário acessa apenas os dados das frotas às quais está vinculado. |
| RNF02 | Segurança | Senhas armazenadas com hash (bcrypt); mínimo de 8 caracteres, com letras e números. |
| RNF03 | Segurança | Sessão em cookie HttpOnly, proteção CSRF e limite de 6 tentativas de login por minuto. |
| RNF04 | Usabilidade | Interface em português, com mensagens de erro claras e indicação do campo com problema. |
| RNF05 | Usabilidade | Interface utilizável em celulares (layout responsivo). |
| RNF06 | Confiabilidade | Operações que alteram mais de uma tabela devem ser atômicas (transação). |
| RNF07 | Manutenibilidade | Código no padrão MVC, com testes automatizados executados a cada push. |
| RNF08 | Portabilidade | Execução em contêineres Docker; banco PostgreSQL. |

### Regras de negócio
| ID | Regra |
|---|---|
| RN01 | A placa é única e aceita o formato antigo (ABC1234) ou Mercosul (ABC1D23), sem diferenciar hífen ou minúsculas. |
| RN02 | A quilometragem de um veículo nunca diminui. |
| RN03 | O CPF do motorista deve ser válido e único dentro da mesma frota. |
| RN04 | Só motoristas ativos, com CNH válida e da mesma frota podem ser vinculados a um veículo. |
| RN05 | A data de conclusão de uma manutenção não pode ser anterior à data agendada; a conclusão antecipada ajusta o agendamento. |
| RN06 | Somente o dono pode excluir uma empresa; dono e administradores da empresa podem editá-la. |

## 4. Casos de uso

```mermaid
flowchart LR
    V((Visitante))
    G((Gestor de frota))
    A((Administrador<br/>do sistema))

    subgraph AutoStatus
        UC01[UC01 Criar conta]
        UC02[UC02 Entrar / Sair]
        UC03[UC03 Ver painel]
        UC04[UC04 Gerenciar empresas]
        UC05[UC05 Gerenciar veículos]
        UC06[UC06 Gerenciar motoristas]
        UC07[UC07 Vincular motorista ao veículo]
        UC08[UC08 Gerenciar manutenções]
        UC09[UC09 Concluir manutenção]
        UC10[UC10 Ver todas as frotas]
    end

    V --- UC01
    V --- UC02
    G --- UC02
    G --- UC03
    G --- UC04
    G --- UC05
    G --- UC06
    G --- UC08
    UC05 -.->|extend| UC07
    UC08 -.->|extend| UC09
    A --- UC10
    A -->|herda| G
```

### Descrição dos principais casos de uso

**UC05 — Gerenciar veículos**
- **Ator:** Gestor de frota · **Pré-condição:** estar logado.
- **Fluxo principal:**
  1. O gestor abre "Minha Frota".
  2. Clica em "Novo Veículo".
  3. Informa placa, marca, modelo, ano e, opcionalmente, cor, km, status e motorista.
  4. Clica em "Salvar".
  5. O sistema valida, grava e mostra o veículo na lista com o aviso "Veículo cadastrado com sucesso!".
- **Fluxos alternativos:**
  - (4a) Placa em formato inválido ou já cadastrada: o sistema destaca o campo e explica o erro.
  - (4b) Ano fora do intervalo: o sistema bloqueia o envio.
  - Editar: o gestor clica no lápis, altera e salva. Se tentar diminuir o km, recebe uma mensagem de erro.
  - Excluir: o gestor clica na lixeira; o sistema pede confirmação e avisa que o histórico de manutenções será apagado.

**UC08/UC09 — Gerenciar e concluir manutenções**
- **Ator:** Gestor de frota · **Pré-condição:** existir ao menos um veículo.
- **Fluxo principal:**
  1. O gestor abre "Manutenções".
  2. Clica em "Nova Manutenção".
  3. Escolhe o veículo, o tipo, a descrição, a data, o status, o custo e o km.
  4. Clica em "Salvar".
  5. Se o status for "Em andamento", o sistema muda o veículo para "Em manutenção".
- **UC09 (extensão):**
  1. O gestor clica em ✔ "Concluir" e confirma.
  2. O sistema marca a manutenção como concluída com a data de hoje, atualiza o km do veículo e o devolve para "Disponível".
- **Fluxo alternativo:** se a data de conclusão for anterior à agendada, o sistema mostra a mensagem de erro no campo.

**UC06/UC07 — Motoristas e vínculo**
- **Fluxo principal:**
  1. O gestor cadastra o motorista (nome, CPF, CNH, categoria, validade, telefone).
  2. Na edição do veículo, escolhe-o como responsável.
- **Fluxos alternativos:**
  - CPF inválido ou repetido: mensagem no campo.
  - Motoristas inativos ou com CNH vencida não aparecem para vínculo; se enviados pela API, são recusados.

## 5. Telas (IHC)

| Tela | Elementos de interface | Princípios aplicados |
|---|---|---|
| Login / Cadastro | Campos de texto, botão principal, mensagem de erro no topo | Clareza; feedback imediato |
| Dashboard | Cards de indicadores clicáveis, barras de status, lista de próximas manutenções, alerta de CNH vencida | Hierarquia visual; o sistema comunica o que está acontecendo |
| Minha Frota | Busca, filtro por status, tabela, badges coloridos, modal de cadastro/edição | Consistência (mesmo padrão em todas as telas); controle do usuário |
| Motoristas | Busca, filtro por situação da CNH (aberto direto pelo alerta do Dashboard), tabela com situação da CNH (verde/laranja/vermelho), máscaras de CPF e telefone | Uso estratégico de cor; prevenção de erros |
| Manutenções | Filtros por veículo e status, total de custo, máscara monetária, sugestões de serviço, ação rápida "Concluir" com confirmação | Ações reversíveis/confirmadas; padrões pré-preenchidos (data de hoje) |
| Minhas Empresas | Formulário por empresa, máscaras de CPF/CNPJ e telefone, aviso de sucesso | Simplicidade |

Os prints das telas estão em [`../situacao-3/evidencias/`](../situacao-3/evidencias/).

## 6. Roadmap (próximas versões)

Itens que surgiram nos testes com usuários ou ficaram fora do escopo, em ordem de prioridade:

| Prioridade | Item | Origem | Observação |
|---|---|---|---|
| 1 | Cadastro próprio de tipos de serviço de manutenção | Carlos Alberto (DF-U06) | Hoje há sugestões no campo; uma tabela de serviços evita duplicidade de vez e permite relatórios por serviço |
| 2 | Lembrete de manutenção periódica também por **data** (ex.: a cada 6 meses) | Evolução de DF-U07 | Complementa o lembrete por km já implementado |
| 3 | Recuperação de senha por e-mail e convite de usuários para a frota | Escopo original | O banco já prevê os papéis owner/admin/member |
| 4 | Controle de abastecimento e de viagens | Escopo original | — |
| 5 | **Plano de manutenção do fabricante pelo modelo, com IA** | Felipe Richter (DF-U08) | Em *standby*: o sistema consultaria uma API de IA para sugerir o plano do manual (ex.: troca de óleo a cada 10.000 km para o modelo). Exige estudo de custo por consulta, de confiabilidade das respostas e de revisão humana antes de gravar |

