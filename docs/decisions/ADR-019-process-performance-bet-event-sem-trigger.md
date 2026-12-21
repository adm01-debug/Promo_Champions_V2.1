# ADR-019 — `process_performance_bet_event` fica sem trigger de propósito

**Status:** aceito · **Data:** 2026-12-18 · **Origem:** varredura das 121 funções
`RETURNS trigger` de `public` (16 sem `CREATE TRIGGER`)

## Contexto

`public.process_performance_bet_event()` (corpo em `supabase/schema.sql:23671`)
existe no banco, tem `GRANT EXECUTE` para `authenticated` e `service_role`
(`schema.sql:32836-32837`) e **não está ligada a nenhum trigger**:

```
grep -E 'EXECUTE FUNCTION public\.process_performance_bet_event' supabase/schema.sql
→ zero linhas
```

Ela já esteve ligada a **duas** tabelas. A migration que a criou
(`supabase/migrations/20260512184157_4fb6807e-164e-43ef-92ea-00266e437054.sql:2`)
também criou `tr_update_bets_on_sale` (`:102-105`, `AFTER INSERT ON public.sales`)
e `tr_update_bets_on_activity` (`:107-110`, `AFTER INSERT ON public.activities`) —
daí o corpo ramificar por `TG_TABLE_NAME` (`schema.sql:23683` e `:23703`).

Os dois triggers foram derrubados **de propósito**, com motivo escrito, em
`supabase/migrations/20261112140200_activities_soft_delete_apostas_placar.sql:53-54`.
A causa está em `:11-17` e o efeito em `:30-32`, que diz literalmente
"`process_performance_bet_event()` fica sem trigger".

## Decisão

**Não religar** e **não remover**. A função fica solta, documentada aqui.

Religar quebra produção, pelos três defeitos já diagnosticados em
`20261112140200:11-17` e ainda presentes no corpo:

1. **Coluna inexistente.** `schema.sql:23697` lê `COALESCE(NEW.value, 0)`, mas
   `public.sales` não tem coluna `value` — só `amount`
   (`schema.sql:3995-4062`; nenhuma migration adiciona `value`). Com **uma**
   aposta `revenue` ativa do vendedor, todo `INSERT` em `sales` falharia com
   `record "new" has no field "value"`.
2. **Contagem em dobro.** `schema.sql:23693` soma `current_value + 1` por cima
   de três recálculos **absolutos** já feitos pelos triggers vivos.
3. **RLS recusa a escrita.** A função é `SECURITY INVOKER`
   (`schema.sql:23671-23674`, sem `SECURITY DEFINER`) e chama
   `check_performance_bets_completion`, que insere em `public.xp_history`
   (`schema.sql:14501`). `xp_history` tem RLS habilitada
   (`schema.sql:29716`) e uma única policy, **só de `SELECT`**
   (`schema.sql:31175`).

Além disso, ela ignorava soft-delete (`deleted_at`), que foi justamente o que a
migration de 12/11 passou a respeitar nos recálculos.

## Quem faz o trabalho hoje

Nada ficou órfão: **três** triggers vivos por tabela, todos gravando em
`public.performance_bets`.

| Tabela | Trigger vivo | Função |
| --- | --- | --- |
| `sales` | `tr_performance_update_sales` (`schema.sql:29022`) | `private.handle_performance_update()` |
| `sales` | `tr_sync_bets_sales` (`schema.sql:29027`) | `sync_performance_bets()` |
| `sales` | `update_bets_on_sale` (`schema.sql:29194`) | `private.trigger_update_performance_bets()` |
| `activities` | `tr_performance_update_activities` (`schema.sql:29021`) | `private.handle_performance_update()` |
| `activities` | `tr_sync_bets_activities` (`schema.sql:29026`) | `sync_performance_bets()` |
| `activities` | `update_bets_on_activity` (`schema.sql:29193`) | `private.trigger_update_performance_bets()` |

Diferença de comportamento: os vivos recalculam o valor **absoluto** a partir de
`sales.amount`/`activities` e respeitam `deleted_at IS NULL`
(`schema.sql:9695` e `:9703`, `:10600` e `:10608`); a função solta fazia **incremento**
(`+1` / `+NEW.value`) e ignorava soft-delete.

O evento de conclusão que ela delegava a `check_performance_bets_completion`
(`schema.sql:23721`) também está coberto:

- `private.handle_performance_update()` — `status = 'won'` (`schema.sql:9713`),
  `resolved_at` e `INSERT INTO public.xp_history` (`:9719`);
- `private.update_performance_bet_progress()` — `won` (`schema.sql:10620`),
  `lost` (`:10632`), `resolved_at`, `xp_history` (`:10626`) e
  `salesperson_xp` (`:10635`).

## Consequência: `check_performance_bets_completion` morreu junto

`public.check_performance_bets_completion(p_salesperson_id uuid)`
(`schema.sql:14475`) tem **um único chamador**: a função deste ADR, em
`schema.sql:23721`. Sem trigger, ela também não executa; restam só os `GRANT`
(`schema.sql:32380-32381`). Mesma decisão: não religar, não remover.

## Armadilha: o backlog de auditoria manda religar

O backlog ainda pede o contrário, e seguir o pedido quebraria toda venda de
vendedor com aposta `revenue` ativa:

- `docs/auditoria/atualizacao-2026-12-14/itens.csv:606` (F4891) —
  "Anexar process_performance_bet_event a trigger real (...) ou removê-la";
- `docs/auditoria/atualizacao-2026-12-14/itens.csv:612` (F4903) — mesma causa,
  sobre `check_performance_bets_completion`.

O auditor leu "sem trigger" como defeito, não como decisão: a evidência de F4891
é `pg_trigger → nenhum trigger usa a função`, que é exatamente o estado
desejado. Esses dois itens devem ser marcados como **decisão registrada**, não
como pendência.

É o **caso inverso** ao de `notify_sale_completion` (PR #1665), que estava solta
por engano e foi religada. Uma função escrita e depurada pode estar solta de
propósito; a prova é a migration que a derrubou, não a existência do corpo.

## O que **não** foi verificado

O PAT do Supabase desta sessão responde **401**, então nada foi conferido em
produção. A lista de triggers vivos sai de `supabase/schema.sql` em
`origin/main` (retrato do banco de produção), **não** de um `pg_trigger` ao
vivo. Nenhuma contagem de `performance_bets` foi medida nesta sessão.

## Por que só documento, sem `COMMENT ON FUNCTION`

O plano previa também uma migration só com `COMMENT ON FUNCTION`, para a decisão
ficar legível em `pg_catalog` (onde o auditor achou o caso). Ela **não** foi
incluída: a versão reservada para esta entrega, `20270124000000`, já está tomada
pela PR aberta #1610
(`supabase/migrations/20270124000000_cron_eventos_despachante.sql`). Duas
migrations com a mesma versão não convivem — o ledger
(`supabase_migrations.schema_migrations`) não reaplica versão registrada, então a
segunda nunca rodaria. Como esta entrega é de documentação e não muda
comportamento, o comentário de banco fica para uma próxima PR com versão livre.

## Como reverter

Nada a reverter: este ADR não muda comportamento. Se um dia a regra de
incremento for desejada, ela precisa de três consertos antes de voltar —
`NEW.amount` no lugar de `NEW.value`, recálculo absoluto no lugar de `+1`, e
`SECURITY DEFINER` (ou policy de `INSERT` em `xp_history`).
