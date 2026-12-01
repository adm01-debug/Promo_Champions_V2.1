# Runbook — backfill de XP das vendas já existentes

**Estado em 2026-12-02:** o backfill **não foi executado**. Este arquivo tem o
script pronto e o que precisa ser decidido antes de rodar.

## Por que não rodou junto com a correção

A migration `20261202004500_award_sale_xp_mantem_total_e_backfill.sql` conserta
`award_sale_xp` (que gravava o histórico e **não** o total — ver o cabeçalho
dela), e a partir dela **toda venda nova credita XP corretamente**, agregado
incluído.

O backfill retroativo das vendas que já existem ficou de fora por uma razão
concreta: **parte das vendas de produção pode ser dado semeado por script.**
`scripts/seed-august-sales.ts:52,72` insere linhas com
`client_name = '__aug2026__'`, `status` `'won'`/`'lost'` e `amount` sintético.
Creditar XP em cima dessas vendas contamina nível, liga, ranking e o prêmio dos
duelos de todo mundo — e desfazer depois significa mexer em dado de negócio.

## 1. Medir primeiro

A sonda `supabase/tests/dados_de_teste_diagnostics.sql` roda contra o banco
oficial no job **SQL Suites (static + remote)** de qualquer PR. Ela responde,
com número de produção:

| Seção | O que diz                                                                   |
| ----- | --------------------------------------------------------------------------- |
| 1     | vendas com marca de semeadura (`client_name` no padrão `__x__`), por status |
| 2     | peso em receita: semeada × real, com o percentual                           |
| 3     | quais marcas existem                                                        |
| 4     | **quanto XP o backfill geraria, com e sem as semeadas**                     |
| 5     | estado atual de `xp_history` e `salesperson_xp`                             |

A seção 4 é a que decide: ela já traz os dois totais, lado a lado.

> A sonda procura só a marca `__%__`. Dado semeado por outro caminho, sem marca,
> não aparece — não leia o resultado como prova de ausência.

## 2. Decidir o recorte

- **Semeadas com peso irrelevante na receita** → rodar o backfill em todas as
  vendas ganhas (o script abaixo, sem o filtro extra).
- **Semeadas com peso relevante** → rodar com o filtro
  `AND COALESCE(client_name, '') NOT LIKE '\_\_%\_\_'`, e tratar a purga das
  semeadas como trabalho próprio (item F0369 da auditoria).

Em qualquer caso, a decisão e o número que a embasou ficam registrados na PR da
migration do backfill.

## 3. Script

Vira uma migration própria em `supabase/migrations/`, com versão maior que a
última aplicada. **Não** rodar à mão: o caminho canônico é o
`apply-migration.yml` (AGENTS.md §7).

```sql
-- O set_config existe porque award_sale_xp exige auth.role() = 'service_role'
-- ou auth.uid() não nulo, e o apply-migration.yml roda via psql como
-- `postgres`, onde os dois são nulos. Mesmo recurso das suítes do repo
-- (supabase/tests/canonical_role_simulation.sql:9).
DO $$
DECLARE
  v_sale record;
  v_resultado jsonb;
  v_creditadas integer := 0;
  v_ja_tinham integer := 0;
  v_sem_xp integer := 0;
  v_sem_vendedor integer := 0;
BEGIN
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);

  FOR v_sale IN
    SELECT id
      FROM public.sales
     WHERE status = ANY (ARRAY['completed', 'won', 'closed'])
       AND salesperson_id IS NOT NULL
       AND deleted_at IS NULL
       -- Descomente para excluir o dado semeado (ver passo 2):
       -- AND COALESCE(client_name, '') NOT LIKE '\_\_%\_\_'
     ORDER BY created_at
  LOOP
    v_resultado := public.award_sale_xp(v_sale.id);

    IF (v_resultado ->> 'awarded')::boolean THEN
      v_creditadas := v_creditadas + 1;
    ELSIF v_resultado ->> 'reason' = 'already_awarded' THEN
      v_ja_tinham := v_ja_tinham + 1;
    ELSIF v_resultado ->> 'reason' = 'no_xp' THEN
      v_sem_xp := v_sem_xp + 1;
    ELSIF v_resultado ->> 'reason' = 'no_salesperson' THEN
      v_sem_vendedor := v_sem_vendedor + 1;
    END IF;
  END LOOP;

  RAISE NOTICE 'backfill de XP: % creditadas, % ja tinham, % sem XP, % sem vendedor',
    v_creditadas, v_ja_tinham, v_sem_xp, v_sem_vendedor;
END;
$$;
```

Depois do laço, repetir a **seção 3** da migration `20261202004500`
(reconciliação `salesperson_xp` = soma de `xp_history`): ela é idempotente e
garante que o agregado fecha com o histórico.

## 4. O que o backfill NÃO faz

- **Não reabre duelo encerrado.** `resolve_weekly_matchups` só apura matchup com
  status próprio, e o script não toca `weekly_matchups`. Os duelos que
  terminaram 0 a 0 continuam encerrados; o XP retroativo entra em total e nível.
- **Não duplica crédito.** `award_sale_xp` serializa por `sale_id` com
  advisory lock e checa `xp_history` antes de inserir — rodar duas vezes dá
  `already_awarded`.

## 5. Conferir depois

```sql
SELECT count(*) AS vendedores, sum(total_xp) AS xp FROM public.salesperson_xp;
SELECT count(*) AS linhas, sum(xp_amount) AS xp FROM public.xp_history;
-- os dois totais de XP têm de ser iguais
```

E a tela: `/competitivo` e o dashboard do vendedor passam a mostrar nível e
progresso em vez de zero (`src/hooks/gamification/useGamificationData.ts:46-47`
lê exatamente `total_xp` e `current_level`).
