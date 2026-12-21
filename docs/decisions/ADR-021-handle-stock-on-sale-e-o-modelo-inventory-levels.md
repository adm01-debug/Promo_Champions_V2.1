# ADR-021 — `handle_stock_on_sale` fica sem trigger, e o modelo `inventory_levels` segue sem escritor na venda

**Status:** aceito · **Data:** 2026-12-18 · **Origem:** varredura de funções `RETURNS trigger` sem `CREATE TRIGGER`

## Contexto

A varredura das funções de gatilho encontrou `public.handle_stock_on_sale()`
escrita e presente em produção (`supabase/schema.sql:21485-21504`) **sem nenhum
trigger apontando para ela**. O nome engana: existe um trigger chamado
`tr_handle_stock_on_sale` em `public.sales`, mas ele executa outra função,
`handle_stock_management()` (`supabase/schema.sql:29015`).

A troca foi **deliberada e está documentada no próprio histórico**:

- `supabase/migrations/20260509161205_431304a3-a756-49a8-bc14-dc5eafc61d83.sql:37`
  cria a função sob o comentário `-- Trigger to deduct stock on completed sale`,
  e `:56-60` liga `tr_handle_stock_on_sale AFTER UPDATE ON public.sales`
  executando `handle_stock_on_sale()`.
- 22 minutos depois,
  `supabase/migrations/20260509162507_90a60455-df25-4ebc-844e-d47c5dc02cdf.sql:28`
  escreve o motivo — `-- Refinar o gatilho de estoque para tratar retornos` —,
  `:29` cria `handle_stock_management()` e `:55-59`
  (`-- Atualizar o gatilho de estoque`) faz `DROP TRIGGER IF EXISTS
  tr_handle_stock_on_sale` e recria **o mesmo nome** apontando para a função
  nova. O corpo antigo ficou no banco, órfão, desde 09/05/2026.

## Decisão

**Não religar** `handle_stock_on_sale()` e **não dar `DROP`** nela. O corpo fica
como está, documentado aqui e por `COMMENT ON FUNCTION`.

## O achado que importa: a substituição trocou os destinos sem dizer

A migration de refino fala em "tratar retornos", mas ela não só adicionou o ramo
de estorno: **mudou a tabela que recebe a baixa**.

| | `handle_stock_on_sale` (órfã) | `handle_stock_management` (viva) |
|---|---|---|
| Destino | `inventory_levels.current_stock` (`schema.sql:21493`) + razão `stock_movements` (`schema.sql:21498`) | `products.stock_quantity` / `sales_count` (`schema.sql:21460-21474`) |
| Predicado | `status = 'completed'` (`schema.sql:21491`) | `status IN ('won','closed')` (`schema.sql:21456`) |
| Idempotência | nenhuma | `stock_reduced` |
| Estorno | nenhum | sim (`schema.sql:21465-21479`) |

As linhas `schema.sql:21493` e `:21498` são as **únicas** escritas em
`inventory_levels` e `stock_movements` em todo o `schema.sql`. Como a função não
tem trigger, a consequência é que **desde 09/05/2026 nenhuma venda abaixa o
contador `inventory_levels.current_stock` nem deixa linha no razão
`stock_movements`**. Nenhuma migration jamais declarou esse modelo abandonado.

Essas duas tabelas não estão mortas — só não são alimentadas pela venda:

- Escritas **à mão, pelo front**: `src/hooks/useInventory.ts:73-98` e
  `src/hooks/useDemandForecast.ts:184-211`.
- **Lidas pelo motor de reposição**:
  `supabase/functions/demand-forecast/index.ts:74`,
  `src/hooks/useStockForecast.ts:21`, `src/hooks/useDemandForecast.ts:101` e
  `:134`, e pelo histórico de estoque do produto em
  `src/hooks/products/useProductStockLog.ts:91`.

## Por que não religar o corpo como está

1. **Predicado divergente.** `'completed'` e `('won','closed')` são todos status
   válidos e distintos no vocabulário de vendas
   (`schema.sql:25466-25490`, guarda `sales_status_no_vocabulario`). Religar
   criaria dois contadores de estoque cobrindo **conjuntos diferentes** de
   fechamento — pior que um contador só desatualizado.
2. **Baixa em dobro garantida.** O lado `inventory_levels` não tem marca de
   idempotência equivalente a `stock_reduced` nem ramo de estorno. Um ciclo
   fechar → reabrir → fechar debitaria `current_stock` **duas vezes** e deixaria
   duas linhas `'exit'`, enquanto `products.stock_quantity` é corretamente
   estornado pelo par vivo.

Corrigir esses dois pontos exige **reescrever o corpo**, não apenas criar o
trigger que falta. Isso é decisão de modelo de estoque, não conserto de gatilho:
está fora deste ADR (ver "Em aberto").

## Quem faz o estoque hoje

O débito e o estorno de `products.stock_quantity` são cobertos pelo par:

- `tr_manage_stock BEFORE INSERT OR UPDATE` → `manage_stock_on_sale()`
  (`schema.sql:29017` e `22469-22490`): debita uma vez no fechamento e grava a
  marca `stock_reduced`.
- `tr_handle_stock_on_sale AFTER UPDATE` → `handle_stock_management()`
  (`schema.sql:29015` e `21450-21483`): estorna no cancelamento e libera a marca.

Desenho fixado em
`supabase/migrations/20261221001000_vendas_valor_total_e_estoque_idempotentes.sql:92-143`
(decisão D004).

## Nota sobre `update_product_stock()`

Na mesma varredura aparece `tr_update_product_stock` (`schema.sql:29035`), ainda
ligado em `public.sales`. Não é pendência: o corpo foi **esvaziado de propósito**
em `supabase/migrations/20261209020000_estoque_merge_e_comissao.sql:82-92`, com
o motivo escrito — *"update_product_stock duplicava o debit das outras duas (as
tres mexiam em products.stock_quantity). Vira no-op explicito para nao debitar
2x."* O corpo atual (`schema.sql:28305-28316`) só tem `RETURN NEW`. **Não dar
`DROP` e não restaurar corpo nenhum ali.**

Registro relevante: essa migration lista as **três** funções que disputavam
`products.stock_quantity` (`manage_stock_on_sale`, `handle_stock_management`,
`update_product_stock`) e **não inclui** `handle_stock_on_sale` — confirmando
que ela nunca foi duplicata de produto, e sim a única escritora do modelo
`inventory_levels`.

## Em aberto (não resolvido aqui)

O motor de reposição decide recompra lendo `inventory_levels.current_stock`
(`supabase/functions/demand-forecast/index.ts:74`,
`src/hooks/useStockForecast.ts:21`), contador que nenhuma venda abaixa. Fechar
esse buraco exige decidir o modelo de estoque — um contador só, ou dois
contadores reconciliados — e reescrever o corpo com marca de idempotência e
estorno. É tarefa própria, com medição, e decisão do dono.
