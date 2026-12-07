# Roteiro de Testes de Aceitação — AutoStatus

Roteiro entregue a cada colega testador. O objetivo é **validar** o sistema (ver se ele atende quem vai usá-lo), complementando a **verificação** feita pelos testes automatizados (ver [laudo-de-qualidade.md](laudo-de-qualidade.md)).

- **Link do sistema:** https://autostatus-mzs6.onrender.com
- **Conta de demonstração:** `demo@autostatus.com` / `autostatus123` (ou crie a sua em "Crie agora")
- **Tempo estimado:** 15 a 20 minutos
- **Como registrar:** em cada caso marque ✅ (funcionou), ❌ (não funcionou) ou ⏭️ (não testou). Se falhar, **tire um print da tela** e descreva o que aconteceu.

> Dica: o servidor gratuito "dorme" quando fica parado. Se a primeira abertura demorar até 1 minuto, é normal.

## 1. Acesso

| ID | Passo | Resultado esperado | Resultado |
|---|---|---|---|
| CT01 | Clique em "Crie agora" e cadastre uma conta nova | Conta criada e você entra direto no Dashboard | |
| CT02 | Tente cadastrar com senha só de letras (ex.: `abcdefgh`) | Mensagem pedindo pelo menos um número | |
| CT03 | Saia ("Sair") e entre com senha errada | Mensagem "Credenciais incorretas." | |
| CT04 | Entre com os dados corretos | Abre o Dashboard | |
| CT05 | Atualize a página (F5) estando logado | Continua logado | |

## 2. Veículos ("Minha Frota")

| ID | Passo | Resultado esperado | Resultado |
|---|---|---|---|
| CT06 | Cadastre um veículo com placa `abc-1d23` | Salvo e exibido como `ABC1D23` | |
| CT07 | Tente cadastrar outro veículo com a mesma placa | Mensagem "Já existe um veículo cadastrado com esta placa." | |
| CT08 | Tente cadastrar com placa `12` e ano `1800` | Campos destacados em vermelho com a explicação do erro | |
| CT09 | Edite um veículo: mude status para "Em uso" e a quilometragem | Alterações aparecem na lista | |
| CT10 | Tente diminuir a quilometragem de um veículo | Mensagem dizendo que não pode ser menor que a atual | |
| CT11 | Use a busca e o filtro de status | A lista mostra só os veículos correspondentes | |

## 3. Motoristas

| ID | Passo | Resultado esperado | Resultado |
|---|---|---|---|
| CT12 | Cadastre um motorista com CPF válido (ex.: `529.982.247-25`) | Motorista aparece na lista com CNH "Válida" | |
| CT13 | Tente cadastrar com CPF `123.456.789-00` | Mensagem "O CPF informado é inválido." | |
| CT14 | Cadastre um motorista com CNH vencida (data no passado) | Aparece com situação "Vencida" | |
| CT15 | Edite um veículo e escolha o motorista do CT12 como responsável | Nome do motorista aparece na coluna "Motorista" | |

## 4. Manutenções

| ID | Passo | Resultado esperado | Resultado |
|---|---|---|---|
| CT16 | Registre uma manutenção com status "Em andamento" | O veículo passa a aparecer como "Em manutenção" em Minha Frota | |
| CT17 | Clique no ✔ ("Concluir") dessa manutenção | Manutenção "Concluída" e o veículo volta a "Disponível" | |
| CT18 | Tente salvar com data de conclusão antes da data agendada | Mensagem de erro sobre as datas | |

## 5. Dashboard, empresas e uso geral

| ID | Passo | Resultado esperado | Resultado |
|---|---|---|---|
| CT19 | Volte ao Dashboard | Números batem com o que você cadastrou | |
| CT20 | Em "Minhas Empresas", altere cidade/UF e salve | Aviso "Empresa atualizada com sucesso!" | |
| CT21 | Abra o sistema pelo celular | Telas utilizáveis (menu pelo botão ☰) | |
| CT22 | Exclua um veículo | Pede confirmação e remove da lista | |

## 6. Perguntas abertas (opinião do testador)

1. O que foi mais fácil de usar?
2. O que foi confuso ou difícil?
3. Alguma mensagem de erro não ficou clara?
4. Que funcionalidade você sentiu falta?
5. Nota geral de 0 a 10:
