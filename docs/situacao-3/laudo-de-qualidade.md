# Laudo de Qualidade — AutoStatus

| | |
|---|---|
| **Sistema** | AutoStatus — controle de frotas (veículos, motoristas e manutenções) |
| **Versão avaliada** | branch `feat/pit2-entrega` |
| **Back-end** | PHP 8.3 / Laravel 12 (MVC), PostgreSQL 16 |
| **Front-end** | React 19 + TypeScript (Vite) |
| **Data** | 07/12/2026 |

## 1. Estratégia de testes

Seguindo o Modelo V, a qualidade foi avaliada em duas frentes:

| Nível | Tipo | Como foi feito | Onde está |
|---|---|---|---|
| Unidade | Verificação | PHPUnit: regra de CPF e normalização de placa | `backend/tests/Unit` |
| Integração | Verificação | PHPUnit chamando a API real com banco SQLite em memória (rotas → controllers → models → banco) | `backend/tests/Feature` |
| Sistema | Verificação | Imagem Docker de produção executada localmente, com login, CSRF e API testados via HTTP | seção 3, DF09 |
| Sistema (exploratório) | Verificação | 22 casos executados no navegador com 5 personas | [testes-exploratorios-personas.md](testes-exploratorios-personas.md) |
| Aceitação | Validação | 5 colegas seguindo o [roteiro de testes](roteiro-de-testes.md) | [testes-com-usuarios.md](testes-com-usuarios.md) |
| Contínuo | Verificação | GitHub Actions roda os testes, o lint e o build a cada push | `.github/workflows/tests.yml` |

## 2. Resultado dos testes automatizados

**46 testes, 158 verificações, 100% aprovados** ([saída completa](evidencias/phpunit-resultado.txt)).

| Módulo | Testes | O que garantem |
|---|---|---|
| Autenticação (`AuthTest`) | 7 | cadastro cria usuário + frota; senha fraca e e-mail repetido recusados; login certo/errado; rotas protegidas exigem login; limite de 6 tentativas/min; API aberta no navegador responde 401 |
| Veículos (`VehicleTest`) | 12 | placa normalizada e única; validações; isolamento entre empresas (403); 404 amigável; motorista com CNH vencida/inativo/de outra frota recusado; km não diminui |
| Motoristas (`DriverTest`) | 7 | CPF válido e único por frota; CNH vencida sinalizada; isolamento; exclusão desvincula o veículo |
| Manutenções (`MaintenanceTest`) | 8 | "em andamento" coloca o veículo em manutenção; "concluída" libera, registra a data e atualiza o km; conclusão antecipada ajusta o agendamento; validação de datas; isolamento |
| Dashboard e empresas | 3 | indicadores contam só a própria frota; CRUD de empresa; bloqueio de empresa alheia |
| Unidade (CPF, placa) | 9 | algoritmo dos dígitos verificadores; normalização da placa |

Como reproduzir:
```bash
docker compose up -d
docker exec autostatus-php php artisan test
```

## 3. Defeitos encontrados na verificação (revisão de código + testes)

Severidade: **Alta** = segurança ou perda/erro de dados · **Média** = funcionalidade incorreta · **Baixa** = usabilidade.

| ID | Defeito encontrado | Severidade | Correção aplicada | Evidência |
|---|---|---|---|---|
| DF01 | A proteção CSRF estava desligada nas rotas da API, mesmo com login por cookie de sessão. Outro site poderia disparar ações em nome do usuário logado. | Alta | Front-end e API passaram a ser servidos no mesmo domínio (nginx); CSRF reativado; axios envia o token `X-XSRF-TOKEN`. | Requisição sem token recusada com HTTP 419 e a mensagem "Sua sessão expirou…"; com o token, o login funciona. |
| DF02 | Cadastrar veículo informando uma empresa inexistente (ou admin sem empresa) gerava **erro 500**. | Média | Regra `exists:companies,id` e mensagem orientando a escolher a frota. | `test_empresa_inexistente_retorna_422_e_nao_erro_500` |
| DF03 | A placa não era padronizada: `ABC-1234` e `abc1234` eram aceitas como veículos diferentes. | Média | Placa gravada sem hífen/espaços e em maiúsculas, validada nos formatos antigo e Mercosul. | `test_nao_permite_placa_duplicada_mesmo_com_formato_diferente`, `VehiclePlateTest` |
| DF04 | O cadastro criava o usuário e depois a frota sem transação: uma falha no meio deixava um usuário sem frota. | Média | Criação dentro de `DB::transaction`. | `test_cadastro_cria_usuario_com_frota_inicial_e_ja_autentica` |
| DF05 | Senha aceita com apenas 8 caracteres quaisquer (ex.: `aaaaaaaa`). | Média | Exigência de letras **e** números. | `test_cadastro_rejeita_senha_fraca_e_email_repetido` |
| DF06 | Erros da API em inglês ou técnicos (ex.: "The brand field is required"); com debug ativo, exibia o rastreamento do erro. | Média | Tratamento central de exceções com respostas JSON em português (401, 403, 404, 419, 422, 429, 500), traduções `pt_BR` e campos com erro destacados no formulário. | `test_valida_campos_obrigatorios_e_formato_da_placa`, `test_veiculo_inexistente_retorna_404_amigavel`, `test_bloqueia_acesso_a_veiculo_de_outra_empresa` |
| DF07 | Quando a sessão expirava, o front-end apagava o usuário do `localStorage`, mas a tela continuava "logada" até recarregar. | Média | A sessão passou a ser consultada no servidor (`/auth/me`), e um 401 manda o usuário para o login na hora. | `frontend/src/lib/api.ts` (evento `auth:unauthorized`) e `AuthContext.tsx`. _Pendente: print da tela voltando ao login após a sessão expirar._ |
| DF08 | O seed do banco tinha um administrador com e-mail pessoal e senha `password` gravados no código, que está num repositório público. | Alta | Usuário master criado a partir de variáveis de ambiente (`ADMIN_EMAIL`/`ADMIN_PASSWORD`); a senha não fica no código. | `database/seeders/DatabaseSeeder.php` |
| DF09 | Na imagem de **produção**, o login retornava erro 500 ("Session store not set on request"): o domínio da aplicação entrava na lista do Sanctum com uma vírgula a mais e a sessão não era iniciada. | Alta | Correção em `config/sanctum.php`; login revalidado na imagem de produção. | Log do container antes da correção; login e dashboard com HTTP 200 depois. |
| DF10 | O logout dividia o limite de tentativas com o login (6/min): quem saísse e entrasse algumas vezes era bloqueado. | Baixa | Logout fora do limitador. | `routes/api.php` |
| DF11 | Avisos com `alert()` do navegador, que travam a tela e quebram o fluxo. | Baixa | Notificações não bloqueantes (toast) de sucesso e de erro. | Telas de Veículos, Motoristas, Manutenções e Empresas |

## 4. Defeitos encontrados nos testes exploratórios por personas

Encontrados ao executar o roteiro no navegador ([relatório](testes-exploratorios-personas.md)).

| ID | Defeito | Severidade | Correção | Evidência |
|---|---|---|---|---|
| DF-P01 | No celular a página ficava mais larga que a tela: o botão "Novo Veículo", os filtros e as colunas Motorista/Status saíam para fora (CT21). | Média | `min-width: 0` na área de conteúdo: só a tabela rola na horizontal; cabeçalho e filtros se reorganizam. | [antes](evidencias/DF-P01-antes-celular-pagina-larga.png) · [depois](evidencias/DF-P01-depois-celular-ajustado.png) |
| DF-P02 | No celular o menu abria por baixo da barra superior (logo escondida) e não fechava ao tocar fora dele. | Baixa | Menu acima da barra e fundo escurecido que fecha o menu ao ser tocado. | [antes](evidencias/DF-P02-antes-menu-celular.png) · [depois](evidencias/DF-P02-depois-menu-celular.png) |
| DF-P03 | Abrir um endereço da API direto no navegador, sem login, gerava erro 500 com rastreamento técnico ("Route [login] not defined") em vez de 401. | Média | Visitante não autenticado na API recebe 401 em JSON. | [antes](evidencias/DF-P03-antes-api-erro-500.png) · [depois](evidencias/DF-P03-depois-api-401.png) · `test_abrir_a_api_pelo_navegador_sem_login_retorna_401_e_nao_500` |
| DF-P04 | O botão rápido "Concluir" numa manutenção agendada para o futuro gravava "agendada 17/12, concluída 07/12" (conclusão antes do agendamento). O aviso também dizia "Veículo liberado" mesmo sem o veículo estar em manutenção. | Média | Conclusão antecipada passa a ajustar a data agendada; aviso corrigido para "Manutenção concluída." | [antes](evidencias/DF-P04-antes-concluida-antes-de-agendada.jpg) · `test_concluir_antes_da_data_agendada_antecipa_o_agendamento` |
| U01 | Os placeholders (ex.: "São Paulo", "SP", "Branco") pareciam valores já preenchidos. Um usuário iniciante pode achar que o campo está salvo. | Baixa | Placeholders em itálico e mais apagados. | Persona P1, tela Minhas Empresas |
| U02 | O link "Cadastrar agora" no Dashboard aparecia roxo (cor padrão do navegador), quase ilegível no tema escuro. | Baixa | Links dentro dos cards na cor primária. | Persona P1 |
| U03 | O placeholder do campo Senha no cadastro aparecia cortado. | Baixa | Texto encurtado para "Mín. 8, com letras e números". | Persona P1 |
| U04 | A mensagem de quilometragem mostrava "50000 km", sem separador de milhar. | Baixa | Formatado como "50.000 km". | Persona P2, CT10 |
| U05 | "Concluir manutenção" era aplicado com um clique, sem confirmação, o que é fácil de acionar sem querer. | Baixa | Passa a pedir confirmação. | Persona P5 |

## 5. Defeitos encontrados nos testes com usuários

_Preencher depois da rodada com os colegas (ver [testes-com-usuarios.md](testes-com-usuarios.md))._

| ID | Testador | Caso | Problema relatado | Severidade | Correção aplicada | Evidência (print antes/depois) |
|---|---|---|---|---|---|---|
| DF-U01 | | | | | | |
| DF-U02 | | | | | | |
| DF-U03 | | | | | | |

## 6. Avaliação por característica de qualidade

| Característica | Situação | Observação |
|---|---|---|
| Adequação funcional | Atende | CRUD completo de empresas, veículos, motoristas e manutenções, com regras de negócio testadas |
| Segurança | Atende | Sessão em cookie HttpOnly, CSRF ativo, limite de tentativas, isolamento entre empresas por policies, senha com requisitos mínimos |
| Confiabilidade | Atende | Operações compostas em transação; erros inesperados não derrubam a tela |
| Usabilidade | Atende | Mensagens em português, campos com erro destacados, busca e filtros; layout responsivo corrigido após o teste no celular (DF-P01/P02) |
| Manutenibilidade | Atende | MVC (Models, Controllers, Resources, Policies, Service de regra de negócio) e testes automatizados no CI |
| Eficiência | Parcial | A hospedagem gratuita "dorme" após inatividade: a primeira requisição pode levar até ~1 min |

## 7. Limitações conhecidas

- Não há testes automatizados de interface (end-to-end): o front-end é verificado por TypeScript, ESLint e build no CI, e validado pelos testes com usuários.
- Não há recuperação de senha por e-mail nem confirmação de e-mail no cadastro.
- Não há tela para convidar outros usuários para uma empresa (o banco já suporta os papéis owner/admin/member).
- Hospedagem gratuita: o banco PostgreSQL gratuito do Render expira em 30 dias.
