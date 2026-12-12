-- Etapa 021 (docs/qa/04-PLANO.md, achado A-43) — fecha a leitura irrestrita
-- de atingimento de meta individual.
--
-- CAUSA
-- No Postgres, policies PERMISSIVE se combinam com OR: basta uma
-- USING (true) para a tabela inteira ficar visivel, mesmo com outra policy
-- restritiva por dono/gestor ja presente. Hoje:
--   quota_attainment_forecasts    "Authenticated can view quota forecasts"  USING (true)
--   quota_attainment_alerts       "Authenticated read alerts"               USING (true)
--   quota_attainment_predictions  "Authenticated read predictions"          USING (true)
--   quota_attainment_predictions  "Allow read for all authenticated users"  TO PUBLIC, USING (auth.role() = 'authenticated')
--   quota_attainment_actions      "Authenticated can view quota actions"    USING (true)
-- (ultima policy de predictions e equivalente a USING(true) para quem
-- autenticou, so TO PUBLIC em vez de TO authenticated — mesmo buraco, fica
-- sem efeito se so a outra for trocada). Qualquer vendedor logado le
-- previsao, alerta e plano de acao de atingimento de meta de qualquer
-- colega.
--
-- CONSERTO
-- Troca as cinco policies amplas por uma por tabela: dono (salesperson_id =
-- get_current_salesperson_id()) ou admin/gestor (is_admin_or_manager).
-- quota_attainment_actions nao tem salesperson_id proprio — so forecast_id
-- (FK para quota_attainment_forecasts) — entao a policy junta por EXISTS
-- contra o forecast dono. Policies de escrita (admin/gestor, "ALL") ficam
-- inalteradas.
--
-- NAO MUDA: grants, colunas, policies de INSERT/UPDATE/DELETE existentes.
--
-- VERIFICACAO (local, nao em producao — ver corpo da PR, sem acesso MCP ao
-- Supabase de producao nesta sessao): Postgres 16 descartavel com o pedaco
-- relevante de supabase/schema.sql replicado (public.salespeople,
-- public.user_roles, public.get_current_salesperson_id,
-- public.is_admin_or_manager, as quatro tabelas quota_attainment_*) mais
-- esta migration, dentro de BEGIN/ROLLBACK:
--   vendedor A (dono de parte das linhas) -> SELECT count(*) das linhas de
--     OUTRO vendedor nas quatro tabelas => 0
--   gestor/admin -> SELECT count(*) total nas quatro tabelas => preservado
-- A aplicacao real depende do merge + auto-apply-migrations.yml.
--
-- Idempotente: DROP POLICY IF EXISTS + CREATE POLICY.

-- ---- public.quota_attainment_forecasts ----

DROP POLICY IF EXISTS "Authenticated can view quota forecasts" ON public.quota_attainment_forecasts;
DROP POLICY IF EXISTS "Dono ou gestor veem forecasts de atingimento de meta" ON public.quota_attainment_forecasts;

CREATE POLICY "Dono ou gestor veem forecasts de atingimento de meta" ON public.quota_attainment_forecasts
  FOR SELECT TO authenticated
  USING (
    salesperson_id = public.get_current_salesperson_id()
    OR public.is_admin_or_manager(auth.uid())
  );

-- ---- public.quota_attainment_alerts ----

DROP POLICY IF EXISTS "Authenticated read alerts" ON public.quota_attainment_alerts;
DROP POLICY IF EXISTS "Dono ou gestor veem alertas de atingimento de meta" ON public.quota_attainment_alerts;

CREATE POLICY "Dono ou gestor veem alertas de atingimento de meta" ON public.quota_attainment_alerts
  FOR SELECT TO authenticated
  USING (
    salesperson_id = public.get_current_salesperson_id()
    OR public.is_admin_or_manager(auth.uid())
  );

-- ---- public.quota_attainment_predictions ----

DROP POLICY IF EXISTS "Authenticated read predictions" ON public.quota_attainment_predictions;
DROP POLICY IF EXISTS "Allow read for all authenticated users" ON public.quota_attainment_predictions;
DROP POLICY IF EXISTS "Dono ou gestor veem predicoes de atingimento de meta" ON public.quota_attainment_predictions;

CREATE POLICY "Dono ou gestor veem predicoes de atingimento de meta" ON public.quota_attainment_predictions
  FOR SELECT TO authenticated
  USING (
    salesperson_id = public.get_current_salesperson_id()
    OR public.is_admin_or_manager(auth.uid())
  );

-- ---- public.quota_attainment_actions ----
-- Sem salesperson_id proprio: dono = dono do forecast referenciado.

DROP POLICY IF EXISTS "Authenticated can view quota actions" ON public.quota_attainment_actions;
DROP POLICY IF EXISTS "Dono ou gestor veem acoes de atingimento de meta" ON public.quota_attainment_actions;

CREATE POLICY "Dono ou gestor veem acoes de atingimento de meta" ON public.quota_attainment_actions
  FOR SELECT TO authenticated
  USING (
    public.is_admin_or_manager(auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.quota_attainment_forecasts qaf
      WHERE qaf.id = quota_attainment_actions.forecast_id
        AND qaf.salesperson_id = public.get_current_salesperson_id()
    )
  );
