# Porta `indicadores-360` — Champions

Contrato do Promo 360, decisão Q70 (23/12/2026). Modelo: `Promo_360_V1/docs/contratos/indicadores-360/_modelo.md`.

Porta: `GET /rest/v1/rpc/indicadores_360_champions`. Somente leitura. `?desde=` é aceito e ignorado: a resposta é sempre completa.
Cabeçalhos: `apikey` e `Authorization: Bearer` com a chave **publicável** do projeto, e a chave de leitura em `X-Indicadores-Chave`.
A chave nunca vai no endereço. Uma por consumidor em `public.indicadores_360_chaves` (guarda só o hash sha256).
Chave ausente ou inválida → **401**.

A versão da função com a chave como argumento é só o cálculo: ninguém de fora a executa.

## Data de estreia

`2027-01-05`. Antes dela a porta devolve `itens: []` — não é falha: não existe dado
real no recorte ainda. O painel mostra "aguardando implantação".

## Indicadores servidos hoje

| Código | Indicador | De onde sai | Entrega |
| --- | --- | --- | --- |
| `P02.F3.I01` | Realizado contra a meta | `orders` (`confirmed`/`preparing`/`shipped`/`delivered`) | sim |
| `P02.F3.I03` | Ticket médio e típico | `orders.total` (média e mediana) | sim |
| `P01.F2.I04` | Meta do mês | `sales_goals.goal_amount` | sim, da estreia em diante, quando o mês tem meta |
| `P01.F4.I02` | Quantidade na etapa | `orders.status`: um item por etapa (`recorte.etapa`) e um de total | sim |
| `P01.F4.I03` | Valor na etapa | `sum(orders.total)`: por etapa e total | sim |
| `P02.F6.I01` | Desconto concedido | `quotes.discount_amount` | sim |
| `P02.F6.I06` | Comissão | `commissions.commission_amount` | sim |

Sem dado no recorte → o item **não vai** na resposta. Nunca zero no lugar de "sem dado".
Etapa vazia é diferente: havendo pedido desde a estreia, ela vai com zero, senão o painel guardaria o último número.

Etapas da jornada: `confirmed`, `preparing` e `shipped`, com o nome em `dimensoes`. Entregue saiu da jornada e não conta como parado.
`recorte.empresa` fica `null` enquanto não houver empresa emissora no pedido.

## O que ainda não entrega (e por quê)

Medido em produção em 23/12/2026:

| Pede a etapa 116/117 | Estado | Falta |
| --- | --- | --- |
| Motivo de perda obrigatório | **Resolvido**: a guarda está ativa em `src/components/quotes/rejeicaoDeOrcamento.ts` + `src/hooks/useQuotes.ts:251` (`MOTIVO_OBRIGATORIO`) e o diálogo `RejeitarOrcamentoDialog.tsx` não deixa confirmar sem motivo. Os 43 rejeitados sem motivo são **todos massa de teste** (`eh_teste = true`, 23/12/2026) — na operação real são **0** | nada |
| Data do evento do cliente | **Implementado** na migration `20270269000000_data_do_evento_do_cliente` (`quotes.data_evento` + `orders.data_evento` + 2 triggers de propagação). 0 pedidos preenchidos até agora: a coluna nasceu em 23/12/2026 | `P02.F2.I06` só aparece quando o orçamento tiver `data_evento` |
| Empresa emissora no pedido | **Nada existe hoje.** Varredura em 23/12/2026: nenhum campo `emissora`/`issuer`/`emitente` em `pg_attribute` de nenhum schema, nenhum em `src/`, nenhuma migration e nenhuma branch. `orders.singu_empresa_id` (comentario da coluna: *"Id da empresa no Singu (dono do cadastro de clientes), copiado do orcamento de origem"*) e o **cliente**, nao quem emite. Tambem nao ha cadastro de empresas do grupo nem campo fiscal de emitente (`clients.cnpj` e do cliente, `suppliers.cnpj` e do fornecedor) | **coluna propria + cadastro de emissores** — precisa do documento Q54/Q65: sem saber se sao 1 ou varias empresas emissoras, se a escolha e automatica (por UF/regime) ou manual no pedido, e se o campo e obrigatorio na formalizacao, qualquer schema seria chute. **Unica lacuna de schema em aberto.** |
| Comissão "fica firme em" | **Regra existe e é consistente**: a data é gravada na formalização do pedido (`private.fn_provisiona_comissao_do_pedido`), então **as 160 provisões com `pedido_id` têm prazo** (75 `pending` + 85 com pedido), e **as 784 sem `pedido_id` não têm** (706 `pending` + 159 firmes) — são comissões de venda fechada **antes** da regra existir, não falha da regra. **Percentual corrigido em 2026-12-24**: `commission_rules` e `salesperson_commission_configs` estavam vazias, então toda comissão caía na reserva de 5% mesmo com o vendedor tendo taxa cadastrada em `salespeople.commission_rate` (9 pessoas a 8%, Administrador a 10%). A migration `20270273000000` criou uma regra por vendedor real com a taxa já cadastrada e `private.fn_commission_rule_for` passou a devolver o valor certo | só o recálculo das provisões históricas, que é decisão do dono |
| Separar venda de teste | **Implementado** na migration `20270267000000_marca_de_venda_de_teste`: `eh_teste` em `orders`/`quotes`/`clients`, 2 triggers de herança e `vw_pedidos_reais`. 268 pedidos + 101 clientes isolados; **717 pedidos reais e R$ 76.230,00 confirmados preservados** | nada |

`P01.F4.I04` (dias na etapa) e `P02.F1.I07` (motivos de perda) dependem de `deal_stage_history` (1.435 linhas), nao dos itens acima.

## Sem dado pessoal

Só viaja a chave do colaborador quando o recorte for por pessoa. Nada de nome, CPF,
telefone ou texto de conversa.

## Avisos

Avisos críticos **não** passam por esta porta: seguem por evento do kit, com carimbo
de hora no fuso de São Paulo (Q77).
