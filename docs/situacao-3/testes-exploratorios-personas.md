# Testes Exploratórios por Personas (feitos pelo desenvolvedor)

Antes da rodada com os colegas, o próprio desenvolvedor (com apoio de um assistente de IA operando o navegador) executou os 22 casos do [roteiro de testes](roteiro-de-testes.md), no papel de 5 perfis de usuário diferentes. O objetivo era encontrar e corrigir defeitos antes de entregar o sistema aos testadores.

> Estes **não** são os testes com os colegas exigidos pela atividade, que estão em [testes-com-usuarios.md](testes-com-usuarios.md). São testes de sistema feitos pelo desenvolvedor.

- **Data:** 07/12/2026
- **Ambiente:** `http://localhost` (Docker), Google Chrome; celular simulado em uma área de 390 px de largura
- **Contas usadas:** conta de demonstração do seed e uma conta criada durante o teste

## Personas

| # | Persona | Objetivo do teste | Casos executados |
|---|---|---|---|
| P1 | **Ana**, gestora de frota sem experiência com sistemas | Primeiro uso: criar conta, cadastrar o primeiro veículo, preencher a empresa | CT01, CT02, CT05, CT06, CT19, CT20 |
| P2 | **Bruno**, que digita tudo errado | Testar validações e mensagens de erro | CT03, CT07, CT08, CT10, CT13 |
| P3 | **Carla**, que usa pelo celular | Acesso e navegação em tela pequena | CT04, CT21 |
| P4 | **Diego**, curioso, tenta acessar dados de outra empresa | Segurança e isolamento entre frotas | 7 tentativas diretas na API + acesso à API pela barra de endereço |
| P5 | **Eduardo**, com pressa, faz o fluxo completo | Motoristas, vínculo com veículo, manutenções, busca, exclusão | CT09, CT11, CT12, CT14, CT15, CT16, CT17, CT18, CT22 |

## Resultado por caso

| Caso | Resultado | Observação |
|---|---|---|
| CT01 Cadastro de conta | ✅ | Entra direto no Dashboard |
| CT02 Senha fraca | ✅ | "A senha deve conter pelo menos um número." ([print](evidencias/CT02-senha-fraca.jpg)) |
| CT03 Senha errada | ✅ | "Credenciais incorretas." ([print](evidencias/CT03-senha-errada.jpg)) |
| CT04 Login correto | ✅ | |
| CT05 F5 mantém sessão | ✅ | |
| CT06 Placa `abc-1d23` | ✅ | Salva como `ABC1D23` ([print](evidencias/CT06-veiculo-cadastrado.jpg)) |
| CT07 Placa duplicada (`abc 1d23`) | ✅ | Bloqueada, mesmo escrita de outro jeito |
| CT08 Placa/ano inválidos | ✅ | Ano barrado pelo navegador; placa com erro no campo ([print](evidencias/CT08-placa-invalida.jpg)) |
| CT09 Editar veículo | ✅ | |
| CT10 Diminuir km | ✅ | Bloqueado ([print](evidencias/CT10-km-menor.jpg)); número sem ponto de milhar → **U04** |
| CT11 Busca e filtro | ✅ | "sav" → Saveiro; filtro "Em manutenção" → Master |
| CT12 Motorista válido | ✅ | CPF repetido na frota barrado antes |
| CT13 CPF/CNH/telefone inválidos | ✅ | 4 erros exibidos ao mesmo tempo, cada um no seu campo ([print](evidencias/CT13-cpf-invalido.jpg)) |
| CT14 CNH vencida | ✅ | Badge "Vencida" ([print](evidencias/CT14-cnh-vencida.jpg)) |
| CT15 Vincular motorista | ✅ | Motorista com CNH vencida nem aparece na lista ([print](evidencias/CT15-motorista-vinculado.jpg)) |
| CT16 Manutenção em andamento | ✅ | Veículo foi para "Em manutenção" ([print](evidencias/CT16-manutencao-em-andamento.jpg)) |
| CT17 Concluir manutenção | ✅ | Veículo voltou a "Disponível" ([print](evidencias/CT17-manutencao-concluida.jpg)); ver **DF-P04** |
| CT18 Datas inválidas | ✅ | Erro no campo de conclusão ([print](evidencias/CT18-datas-invalidas.jpg)) |
| CT19 Dashboard | ✅ | Números conferem com o cadastrado |
| CT20 Empresa | ✅ | UF convertida para maiúsculas |
| CT21 Celular | ❌ → corrigido | **DF-P01** e **DF-P02** |
| CT22 Excluir veículo | ✅ | Pede confirmação com aviso do histórico ([print](evidencias/CT22-veiculo-excluido.jpg)) |
| P4: invasão via API (7 tentativas) | ✅ | Ver, editar, excluir e criar em outra empresa → 403/422 com mensagem em português |
| P4: API aberta pela barra de endereço | ❌ → corrigido | **DF-P03** |

**Total:** 22 casos + 2 verificações de segurança. 21 casos passaram de primeira; 1 falhou e foi corrigido. Foram encontrados 4 defeitos e 5 problemas de usabilidade, todos corrigidos (detalhes no [laudo](laudo-de-qualidade.md#4-defeitos-encontrados-nos-testes-exploratórios-por-personas)).

## Ocorrência fora do sistema

O gerenciador de senhas **Bitwarden** instalado no navegador injeta uma barra invisível no topo da página, depois de um cadastro, que bloqueia cliques no botão "Novo Veículo" e em alguns campos. Isso **não é defeito do AutoStatus**, mas vale avisar aos testadores: se um botão "não responder", recarregar a página resolve.
