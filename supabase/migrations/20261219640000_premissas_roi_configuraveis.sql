-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança já está em produção: ledger supabase_migrations.schema_migrations
-- tem a linha version='20261219640000'
-- name='20261219640000_premissas_roi_configuraveis', com `statements` NULL
-- (texto original da migration não ficou gravado). Este arquivo documenta o
-- estado atual via introspecção do catálogo (information_schema.columns,
-- pg_constraint, pg_indexes, pg_policies, information_schema.role_table_grants,
-- medidos em 2026-12-13), não foi possível recuperar o DDL textual original.
--
-- OBJETO IDENTIFICADO: tabela public.lead_source_configs — guarda as premissas
-- (orçamento mensal e CPL-alvo) usadas por public.calculate_source_roi() para
-- calcular o ROI por canal de origem de lead:
--   roi_index = soma(amount das vendas do canal) / monthly_budget
-- Confirmado por pg_get_functiondef(calculate_source_roi): a função lê
-- monthly_budget de public.lead_source_configs filtrando por source_name.
--
-- Tabela JÁ EXISTE em produção (6 colunas, sem updated_at — convenção de
-- docs/SCHEMA_CONVENTIONS.md não foi aplicada originalmente a este objeto;
-- fora do escopo desta reconciliação acrescentar o que a produção não tem,
-- ver "Próximos passos"). RLS já habilitado, com uma única policy de leitura.
CREATE TABLE IF NOT EXISTS public.lead_source_configs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  source_name text NOT NULL,
  monthly_budget numeric DEFAULT 0,
  target_cpl numeric DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT lead_source_configs_pkey PRIMARY KEY (id),
  CONSTRAINT lead_source_configs_source_name_key UNIQUE (source_name)
);

ALTER TABLE public.lead_source_configs ENABLE ROW LEVEL SECURITY;

-- Policy vigente (confirmada via pg_policies): só SELECT, para qualquer
-- usuário autenticado. INSERT/UPDATE/DELETE não têm policy própria — com RLS
-- ligado e sem policy, ficam bloqueados para authenticated (passam só para
-- o dono da tabela / service_role), igual à produção hoje.
DROP POLICY IF EXISTS "Allow read for all authenticated users" ON public.lead_source_configs;
CREATE POLICY "Allow read for all authenticated users"
  ON public.lead_source_configs
  FOR SELECT
  USING (auth.role() = 'authenticated'::text);

-- Grants mínimos (confirmados via information_schema.role_table_grants):
-- authenticated e service_role têm os mesmos privilégios de tabela; RLS é
-- quem efetivamente restringe authenticated a SELECT.
GRANT SELECT, INSERT, UPDATE, DELETE, REFERENCES, TRIGGER
  ON public.lead_source_configs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE, REFERENCES, TRIGGER, TRUNCATE
  ON public.lead_source_configs TO service_role;
