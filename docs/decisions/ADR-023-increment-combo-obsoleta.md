# ADR-023: `public.increment_combo` declarada obsoleta (sem DROP)

## Status

Aceito — Dezembro 2026

## Contexto

Uma varredura das 471 funções do schema `public` encontrou 121 funções com `RETURNS trigger`, das quais 16 não estão ligadas a nenhum `CREATE TRIGGER`. `public.increment_combo(p_salesperson_id uuid)` apareceu nessa classe de "função escrita, depurada e endurecida, mas que não é chamada por ninguém": ela não é função de trigger, tem grant apenas para `service_role` (`supabase/schema.sql:32722`) e **zero chamadores** em `src/`, em `supabase/functions/` e no cron — a mesma contagem já tinha sido feita em `supabase/migrations/20261219680000_revoga_xp_de_liga_e_combo_do_usuario.sql:16`, que por isso revogou o `EXECUTE` dela de `authenticated`.

A função foi escrita para alimentar `public.combo_tracking`, a tabela que sustenta o indicador de combo da tela `/arena` (`src/pages/ArenaCompetitiva.tsx:330` renderiza `<ComboIndicator>`, alimentado por `src/hooks/useCombo.ts:9` → `comboService.getTodayCombo`, `src/services/comboService.ts:34-45`). **A tela existe e funciona** — ou seja, este não é um caso de função órfã por falta de consumidor.

## Decisão

`public.increment_combo` é declarada **obsoleta e substituída**. Ela **não é removida**: nenhum `DROP FUNCTION`. A migration `20270128000000_liga_semanal_ganha_alimentador.sql` apenas registra o fato com um `COMMENT ON FUNCTION`, para que a próxima varredura não a trate como regra perdida a religar.

Remover exigiria confirmar em produção que nada mais a chama (o PAT do Supabase desta sessão responde 401 — ver "Não verificado"), e o ganho de apagar uma função sem chamadores não paga esse risco.

## Quem faz o trabalho hoje

O trigger **vivo** `tr_sync_combo_activities` (`supabase/schema.sql:29030`) → `public.sync_combo_on_activity()` (`supabase/schema.sql:26107-26150`), criado em `supabase/migrations/20261117001000_combo_gamificacao_trigger.sql:89-93`. Ele faz `INSERT ... ON CONFLICT (salesperson_id, combo_date)` em `public.combo_tracking` a cada atividade inserida — **mesmo destino e mesmas colunas** (`actions_count`, `current_tier`, `current_multiplier`, `max_tier_today`) que `increment_combo` grava em `supabase/schema.sql:21665-21671`.

A substituição tem motivo escrito, em `20261117001000_combo_gamificacao_trigger.sql:1-29`:

> "nada no sistema alimentava a tabela: comboService.registerAction nao era chamado por ninguem"
>
> "Decisao: alimentar pelo BANCO, nao pelo frontend."

## Por que a obsoleta é esta, e não a que ficou

`increment_combo` não é uma cópia equivalente que se possa religar no lugar do trigger. Os dois corpos divergem em três pontos, todos contra ela:

| # | `increment_combo` (schema.sql:21665-21671) | `sync_combo_on_activity` (schema.sql:26133-26146) |
|---|---|---|
| 1 | Escada **linear**: `current_tier = LEAST(current_tier + 1, 10)` e `current_multiplier = LEAST(current_multiplier + 0.1, 3.0)` — chega a tier 10 e produz multiplicadores como 1.1 e 1.2 | Deriva tier e multiplicador dos **limiares** de `actions_count` 0/3/5/8/12 → 1.0/1.5/2.0/2.5/3.0 |
| 2 | Só `UPDATE ... WHERE combo_date = CURRENT_DATE`: no **primeiro combo do dia** não existe linha, e ela devolve `false` sem fazer nada | `INSERT ... ON CONFLICT`: cria a linha do dia |
| 3 | `CURRENT_DATE`, em **UTC** — vira o dia errado à noite | `(COALESCE(NEW.created_at, now()) AT TIME ZONE 'America/Sao_Paulo')::date` |

A divergência (1) é a que quebra a tela: os limiares do trigger espelham `COMBO_TIERS` de `src/services/comboService.ts:4-10` (0 → "Normal" x1.0, 3 → "Aquecendo" x1.5, 5 → "Em Chamas!" x2.0, 8 → "Imparável!" x2.5, 12 → "LENDÁRIO!" x3.0), travados pelo teste `src/services/comboService.test.ts`. Tier 10 e multiplicador 1.1 **não existem no front**.

## Consequências

- `public.increment_combo` continua no banco, com `COMMENT` apontando para este ADR (ADR-023) e para quem a cobre.
- Varredura futura de funções soltas deve ler o `COMMENT` antes de classificar: esta é classe (C) duplicata morta, não (B) regra perdida.
- O caminho de combo em produção segue sendo o trigger em `public.activities`. Quem precisar mudar limiar de combo muda `sync_combo_on_activity` **e** `COMBO_TIERS`, nunca esta função.

## Não verificado

Nada foi conferido no banco de produção: o PAT do Supabase desta sessão responde **401**. Toda a evidência acima vem de `supabase/schema.sql` (o retrato do banco de produção em `origin/main`), das migrations e do código em `src/`. Em particular, **não** foi medido em produção: se `public.combo_tracking` tem linhas com `current_tier > 4` (resíduo de alguma chamada antiga de `increment_combo`) e se algum consumidor externo ao repositório chama a função via `service_role`.
