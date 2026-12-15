-- Regressao D076: o replay de migrations do zero morria em 20251228000001_add_soft_delete.sql
-- (`ALTER TABLE deals` -> relation "deals" does not exist). `deals` e' da geracao SalesPro,
-- descontinuada: nao nasce em nenhuma migration, nao esta em schema.sql (421 tabelas, #1532)
-- nem em src/integrations/supabase/types.ts, e nenhum codigo le `from('deals')`.
-- As 85 migrations que ainda falam de deals passam a ter alvo, em vez de derrubar o replay
-- (e, com ele, o Supabase Preview de toda PR).
BEGIN;

CREATE TABLE IF NOT EXISTS public.deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  value numeric,
  stage text,
  status text,
  client_id uuid,
  owner_id uuid,
  company_id uuid,
  contact_id uuid,
  pipeline_id uuid,
  expected_close_date date,
  probability integer,
  is_admin boolean DEFAULT false,
  description text,
  assigned_to uuid,
  created_by uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.deals IS
  'Tabela da geracao SalesPro, descontinuada. Existe so para o replay de migrations do zero (D076). Nao usar em codigo novo.';

ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS deals_admin_only ON public.deals;
CREATE POLICY deals_admin_only ON public.deals
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::public.app_role
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::public.app_role
  ));

REVOKE ALL ON TABLE public.deals FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.deals TO authenticated;
GRANT ALL ON TABLE public.deals TO service_role;

COMMIT;
