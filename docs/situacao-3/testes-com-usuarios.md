# Testes da Solução com Usuários (validação por pares)

Cinco colegas testaram o AutoStatus em produção (https://autostatus-mzs6.onrender.com) a partir do [roteiro de testes](roteiro-de-testes.md), resumido numa mensagem de WhatsApp.
Os campos abaixo trazem **o relato de cada testador**, transcrito como foi enviado (entre aspas) ou resumido sem mudar o sentido. Campos que o testador não respondeu ficam marcados como "não informado".
Os prints de antes/depois das correções estão em [`evidencias/`](evidencias/), e cada ponto foi registrado no [laudo de qualidade](laudo-de-qualidade.md), seção 5.

---

## Testador 1 — Walter Rodrigues Junior

- **Data do teste:** 07/12/2026 (13h10, pelo WhatsApp)
- **O que testou e funcionou:** cadastro de motorista (o registro foi gravado).
- **O que testou e não funcionou – o que deve ser corrigido:** "cadastrei o motorista eu, mas tive q dar refresh pra listar" → o motorista novo só apareceu na lista depois de recarregar a página (**DF-U03**).
- **Funcionalidade não testada (faltou ou não foi implementada):** máscaras nos campos: "mascara monetaria em: Registrar manutenção" (**DF-U04**), "de CNPJ / CPF" e "de telefone" (**DF-U05**).
- **Sugestões / nota:** "mascara de tudo". Nota não informada.

## Testador 2 — Carlos Alberto Ribeiro da Silva Junior

- **Data do teste:** 07/12/2026
- **O que testou e funcionou:** "Todas as funcionalidade disponíveis estão funcionando".
- **O que testou e não funcionou – o que deve ser corrigido:** "não encontrei nada".
- **Funcionalidade não testada (faltou ou não foi implementada):** "Senti falta de travas nos tipos de manutenção, um cadastro em separado, para evitar Troca de óleo e outro registro Trocas de Oleo, teremos dois tipos..." (**DF-U06**).
- **Sugestões / nota:** **9**.

## Testador 3 — Felipe Richter de Paula

- **Data do teste:** 07/12/2026 (16h03–16h05, pelo WhatsApp)
- **O que testou e funcionou:** não informado.
- **O que testou e não funcionou – o que deve ser corrigido:** não informado (nenhuma falha relatada).
- **Funcionalidade não testada (faltou ou não foi implementada):** sugeriu funcionalidades em dois níveis:
  - simples: "da pra colocar km faltante para proxima troca de oleo por exemplo, registro de manutenções periodicas" (**DF-U07**, implementado);
  - complexo: "um busca de manutenções de manual pelo modelo, com api de IA provavelmente funcionaria mais facil, mas seria mais caro" (**DF-U08**, no roadmap).
- **Sugestões / nota:** as acima. Nota não informada.

## Testador 4 — Maria Fernanda Faria

- **Data do teste:** relato recebido em 07/12/2026 (data do teste não informada).
- **O que testou e funcionou:** não informado.
- **O que testou e não funcionou – o que deve ser corrigido:** "ao clicar no alerta de 'ver motoristas' exibir apenas aqueles que se enquadram na categoria de vencidas" → o link do alerta de CNH vencida no Dashboard abria a lista com todos os motoristas (**DF-U01**).
- **Funcionalidade não testada (faltou ou não foi implementada):** não informado.
- **Sugestões / nota:** nota não informada.

## Testador 5 — Giovani Honorio das Neves

- **Data do teste:** relato recebido em 07/12/2026 (data do teste não informada).
- **O que testou e funcionou:** "Tudo o que eu testei aqui funcionou direitinho! Testei pelo celular, o layout também está bem responsivo" (CT21).
- **O que testou e não funcionou – o que deve ser corrigido:** nenhum bug. Observação de layout: "no dashboard desktop que poderia estar tudo dentro de um container, pra centralizar as paradas no meio da tela.. tem um espaço vazio no canto direito" (**DF-U02**).
- **Funcionalidade não testada (faltou ou não foi implementada):** não informado.
- **Sugestões / nota:** centralizar o conteúdo no desktop. Nota não informada.

---

## Consolidação

| Testador | Área testada | Funcionou | Problema / sugestão | Registro no laudo | Situação |
|---|---|---|---|---|---|
| Walter Rodrigues Junior | Motoristas, Manutenções, Empresas | Cadastro de motorista | Lista só atualizou após recarregar; faltavam máscaras de valor, CPF/CNPJ e telefone | DF-U03, DF-U04, DF-U05 | Corrigido (DF-U03: mitigado, ver laudo) |
| Carlos Alberto R. da Silva Jr. | Todas as funcionalidades | Tudo | Padronizar os tipos de serviço da manutenção | DF-U06 | Parcial (sugestões de serviço); cadastro próprio fica para a próxima versão |
| Felipe Richter de Paula | Manutenções | — | Mostrar km que falta para a próxima troca (manutenção periódica); buscar o manual do fabricante com IA | DF-U07, DF-U08 | DF-U07 implementado; DF-U08 no roadmap |
| Maria Fernanda Faria | Dashboard, Motoristas | — | Alerta "Ver motoristas" deveria filtrar as CNHs vencidas | DF-U01 | Corrigido |
| Giovani Honorio das Neves | Geral, celular (CT21) | Tudo, inclusive no celular | Conteúdo do desktop alinhado à esquerda, com espaço vazio à direita | DF-U02 | Corrigido |

Falhas apontadas → registradas como **DF-U01, DF-U02…** na seção "Defeitos encontrados nos testes com usuários" do [laudo de qualidade](laudo-de-qualidade.md).
