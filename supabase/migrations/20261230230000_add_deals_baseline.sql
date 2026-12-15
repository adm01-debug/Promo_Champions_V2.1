-- Regressao D076: o replay de migrations do zero morria antes de chegar em qualquer migration
-- desta PR, e por isso o Supabase Preview ficava vermelho em toda PR do repo. Este trecho e'
-- `-- types-drift: pre-migration` e so roda no replay do zero; em banco existente ele e' no-op.
BEGIN;

-- (1) `deals` para 20251228000001_add_soft_delete.sql:21 poder seguir. Bloco embutido abaixo.
-- `deals` e' da geracao SalesPro, descontinuada: nao nasce em nenhuma migration, nao esta em
-- schema.sql (421 tabelas, #1532) nem em src/integrations/supabase/types.ts, e nenhum codigo faz
-- `from('deals')`. Mas 85 migrations ainda falam dela, e 20251228000001 aborta o replay inteiro
-- com `relation "deals" does not exist`. A tabela entra aqui, no mesmo ponto do replay em que a
-- primeira migration a procura, so para o replay seguir; nada le nem escreve nela.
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

-- user_roles nasce em 20251214103344 sem `is_admin`, mas 20251228000001 (:212-340) le
-- `user_roles.is_admin` nas policies e na funcao do soft delete. Entra aqui, antes dela.
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false;
UPDATE public.user_roles SET is_admin = true
 WHERE role = 'admin'::public.app_role AND is_admin = false;

COMMIT;
