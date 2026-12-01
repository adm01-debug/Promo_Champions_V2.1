-- Enable RLS on leads table (central SDR CRM table was missing protection).
-- Baseline permissive policy preserves current app behaviour; tighten per-role later.
--
-- GUARDA ACRESCENTADA EM 2026-12-01
-- `public.leads` NAO existe no banco oficial: nao aparece em
-- src/integrations/supabase/types.ts (gerado do schema) e esta migration esta
-- entre as 594 marcadas como aplicadas sem nunca rodar
-- (20261117090000_marca_594_migrations_como_aplicadas.sql, que e INSERT-only no
-- ledger). Rodando do zero — que e exatamente o cenario do plano de
-- recuperacao de desastre, docs/DR_PLAN.md — o ALTER TABLE abortava com
-- "relation public.leads does not exist" e o replay parava aqui.
--
-- A guarda e o mesmo to_regclass que 20261027131000_agent_runs_r3_rls_lockdown.sql:119
-- ja usa para a mesma tabela. Com a tabela presente, o comportamento e
-- identico ao original; sem ela, a migration e no-op em vez de aborto.
--
-- A policy `USING (true)` continua permissiva de proposito (era o
-- comportamento vigente do app quando esta migration foi escrita) — se a
-- tabela for criada algum dia, apertar por papel e trabalho proprio, com o
-- contexto da epoca. O DROP POLICY IF EXISTS antes do CREATE torna o replay
-- repetivel.
DO $$
BEGIN
  IF to_regclass('public.leads') IS NULL THEN
    RAISE NOTICE 'public.leads nao existe neste banco — RLS de leads nao se aplica';
    RETURN;
  END IF;

  EXECUTE 'ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY';
  EXECUTE 'DROP POLICY IF EXISTS "leads_authenticated_all" ON public.leads';
  EXECUTE $pol$
    CREATE POLICY "leads_authenticated_all"
      ON public.leads
      FOR ALL
      TO authenticated
      USING (true)
      WITH CHECK (true)
  $pol$;
END;
$$;
