# Auditoria — atualização de 14/12/2026

Atualiza a [auditoria consolidada de 05/12](../auditoria-consolidada-2026-12-05/README.md) com três fontes:

1. **Os 189 PRs mergeados de 05/12 a 14/12** (até `e0555f4`). Cada PR foi cruzado com os 2.598
   itens abertos. Um segundo agente tentou refutar cada fechamento contra o código e o snapshot do
   banco de 12/12 22:30 UTC (branch `contexto`).
2. **Regras de negócio** (`R###`). Cada regra documentada foi conferida contra o que o código e o
   banco fazem de fato.
3. **Documentos de plano criados depois de 05/12** (`P###`). Promessas novas que ainda não estão
   cumpridas.

## Resumo

| Medida                                               | Quantidade |
| ---------------------------------------------------- | ---------: |
| Itens abertos em 05/12                               |      2.598 |
| Fechados pelos PRs, confirmados pelo cético          |    **193** |
| Avançaram, mas continuam parciais                    |        263 |
| Pioraram                                             |         12 |
| Regressões novas trazidas pelos PRs (`D###`)         |     **97** |
| Regras de negócio quebradas ou indefinidas (`R###`)  |        142 |
| Pendências de planos novos (`P###`)                  |         24 |
| **Total aberto hoje**                                |  **2.668** |
| Dependem de decisão, credencial ou aprovação do dono |        349 |

Das 164 regras conferidas, 106 foram confirmadas como problema e 36 contestadas (ficam na lista com
a contestação anotada). 22 foram refutadas e vão para `refutados.csv`. Dos 144 achados em planos
novos, 39 foram refutados, 85 já estavam catalogados e 24 entraram como novos.

## Quebrado agora: deploy de produção travado

Desde **14/12 às 00:05 UTC** (último `updatedAt` do projeto `promo-champions-v2-1` na Vercel), todo deploy de
produção sai `BLOCKED`, seja de quem for: `88e21c0` (#1423), `4964789` (#1427) e `cba2ac4` (#1430). O último deploy
`READY` é `e0555f4` (#1404, 13/12 23:37 UTC).

A causa não é o autor do commit: `e0555f4` tem o mesmo autor e coautor e subiu. O que mudou foi a configuração do
projeto. Nada mergeado depois de 13/12 23:37 está no ar até alguém liberar o deploy no painel da Vercel.

## O mais grave que os PRs trouxeram

| Item | Efeito no negócio                                                                                                                                                                                              |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D078 | Converter orçamento em pedido falhou: o CHECK novo de `quotes.status` não aceitava `converted`. Já corrigido na main pela #1312 (migration `20261219365000`), depois do snapshot; falta confirmar em produção. |
| D003 | O total de compras do cliente conta venda fechada em dobro a cada edição e não estorna cancelamento.                                                                                                           |
| D004 | O estoque baixa de novo ao editar venda ganha que ainda não tinha baixado, sem olhar o status anterior.                                                                                                        |
| D033 | A fila de vendas para o Finance/Supply não tem consumidor: nada autoriza nem agenda o `sales-dispatch`.                                                                                                        |
| D034 | Quando o consumidor for ligado, o backfill manda ~240 vendas antigas ao Finance, que abriria contas a receber de vendas já liquidadas.                                                                         |
| D042 | Duas migrations usaram a mesma versão (`20261214130000`). Uma delas pode nunca ter sido aplicada.                                                                                                              |
| D001 | O SMS do MFA nunca sai: o setup grava um código e a função de envio recusa por "aguarde 60 s".                                                                                                                 |
| D059 | Tarefa de cadência barrada por janela de silêncio fica "skipped" para sempre; o próximo ciclo não tenta de novo.                                                                                               |

## Regras de negócio críticas (`R###`)

- **R001:** a tela calcula comissão com a taxa do vendedor (10% padrão), mas o banco grava por `commission_rules`, que está vazia: toda comissão gravada sai a 5%.
- **R021:** o mesmo evento de cotação leva a venda a status diferentes conforme o caminho.
- **R022:** orçamento criado na tela não converte em venda/pedido (itens só no jsonb).
- **R039:** o multiplicador 2x e os limites da aposta de XP só existem na tela; pela API, qualquer vendedor grava uma aposta com multiplicador e valores livres, e o trigger paga ao bater a meta.
- **R135:** o cadastro público segue aberto e toda conta nova vira vendedor, com permissão para criar clientes e pedidos, contra a regra "só entra quem a empresa convida".

## Arquivos

| Arquivo                      | Conteúdo                                                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `itens.csv`                  | Lista completa do que está aberto hoje (2.668 linhas), no mesmo formato da de 05/12.                                    |
| `fechados-desde-05-12.csv`   | Os 193 itens fechados, com o PR e a evidência de fechamento.                                                            |
| `regras-de-negocio.csv`      | As 164 regras conferidas, com o veredito (confirmado, contestado ou refutado) e a evidência.                            |
| `refutados.csv`              | Achados descartados por verificação, com o motivo.                                                                      |
| `codigo-sem-uso.md` / `.csv` | Código construído e nunca ligado: 9 arquivos e 37 exports, classificados, com o destino de cada funcionalidade perdida. |
| `relatorio-da-sessao.md`     | Registro completo da sessão: método, achados, PRs, cada evento do GitHub e o que foi feito com ele.                     |
| `por-modulo.md`              | Os 2.668 itens abertos por módulo e categoria, com texto inteiro, evidência e fonte.                                    |
| `regressoes.md`              | As 97 regressões, por módulo.                                                                                           |
| `regras-de-negocio.md`       | As 164 regras, uma seção por regra: o que diz, o que o sistema faz, efeito e veredito.                                  |
| `decisoes-do-dono.md`        | Os 349 itens que dependem do dono.                                                                                      |
| `fechados.md`                | Os 193 itens fechados, com o PR e a evidência.                                                                          |
| `refutados.md`               | Os 61 achados derrubados, com o motivo.                                                                                 |

Prefixos dos ids: `F`, `L`, `N`, `E`, `CI-` vêm de 05/12; `D` = regressão nova; `R` = regra de negócio;
`P` = plano novo. A coluna `verificacao` diz se o cético confirmou, corrigiu ou não chegou a ver o item.

## Limites

- O deploy das edge functions não pôde ser conferido: a Management API respondeu 401 nesta sessão.
  Itens que dependem disso estão marcados como "NÃO VERIFICÁVEL".
- O banco foi lido pelo snapshot de 12/12 22:30 UTC. PRs mergeados depois disso foram julgados só pelo código.
