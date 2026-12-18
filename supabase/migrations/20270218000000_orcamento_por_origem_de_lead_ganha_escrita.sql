-- Abre a escrita de `lead_source_configs` para admin/gestor.
--
-- Causa: a tabela nasceu em 20260511191111 com UMA única policy, de leitura
-- ("Allow read for all authenticated users", FOR SELECT). Os GRANTs de
-- INSERT/UPDATE/DELETE para `authenticated` existem, mas com RLS ligada e sem
-- policy permissiva de escrita o Postgres recusa toda gravação — nem admin
-- logado consegue inserir. Resultado: a tabela nunca teve produtor e nunca teve
-- linha, enquanto DOIS leitores dependem dela:
--   - src/hooks/useLeadSourceAnalysis.ts:80 (tela /fonte-leads);
--   - public.calculate_source_roi (corpo da função consulta monthly_budget).
-- Efeito para o dono: em /fonte-leads o ROI e o custo por lead de cada origem
-- saem sempre `undefined`, porque `periodInvestment` é 0
-- (useLeadSourceAnalysis.ts:136-139), e o investimento total fica 0
-- (useLeadSourceAnalysis.ts:173-177).
--
-- Correção: policies de escrita restritas a admin/gestor — o mesmo papel que o
-- guarda da rota /fonte-leads já exige (`requireAdminOrManager`,
-- src/routes/AppRoutes.tsx:350-355) — mais a coluna `updated_at` com trigger,
-- exigida por docs/SCHEMA_CONVENTIONS.md (a tabela só tinha `created_at`).
-- A leitura continua como está: todo usuário autenticado lê.

ALTER TABLE public.lead_source_configs
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone NOT NULL DEFAULT now();

COMMENT ON COLUMN public.lead_source_configs.updated_at IS
  'Data e hora da última alteração do orçamento da origem (trigger).';

-- `update_updated_at_column` já é a função de trigger usada pelas demais tabelas
-- do schema (ex.: webhook_allowed_domains, call_recording_ingest_jobs).
DROP TRIGGER IF EXISTS set_updated_at_lead_source_configs ON public.lead_source_configs;
CREATE TRIGGER set_updated_at_lead_source_configs
  BEFORE UPDATE ON public.lead_source_configs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Escrita: só admin/gestor. `is_admin_or_manager(auth.uid())` é o mesmo
-- predicado já usado nas policies de escrita de ab_tests e account_contacts.
DROP POLICY IF EXISTS lead_source_configs_insert_admin_gestor ON public.lead_source_configs;
CREATE POLICY lead_source_configs_insert_admin_gestor
  ON public.lead_source_configs
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS lead_source_configs_update_admin_gestor ON public.lead_source_configs;
CREATE POLICY lead_source_configs_update_admin_gestor
  ON public.lead_source_configs
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS lead_source_configs_delete_admin_gestor ON public.lead_source_configs;
CREATE POLICY lead_source_configs_delete_admin_gestor
  ON public.lead_source_configs
  AS PERMISSIVE FOR DELETE TO authenticated
  USING (public.is_admin_or_manager(auth.uid()));
