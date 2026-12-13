-- Etapa 020 (achado A-43): previsao e saude de negocio estavam legiveis por
-- qualquer autenticado. Seis tabelas tinham SELECT USING (true) ou
-- auth.role() = 'authenticated', entao todo vendedor enxergava o risco, a
-- probabilidade e o forecast dos colegas.
--
-- Predicado unico, o mesmo de nps_surveys_select_owner_or_manager
-- (20260416204402_75401a87-25f7-449b-baf9-b6f553bd2129.sql:49):
--   dono do registro OR public.is_admin_or_manager(auth.uid())
-- Onde nao existe coluna de dono, o vinculo e sale_id -> sales.salesperson_id.
-- Em forecast_snapshots/forecast_confidence_scores owner_id NULL significa
-- "agregado sem vendedor" (snapshot-forecast grava salesperson_id ?? null):
-- continua legivel, porque nao e dado pessoal e a tela de previsao da empresa
-- depende dele.
--
-- Reverter: recriar as policies antigas (os nomes DROPADOS estao no cabecalho
-- de cada bloco abaixo). Nenhuma coluna, indice ou dado muda.

BEGIN;

-- ---- deal_health_history (owner_id NOT NULL) ----
DROP POLICY IF EXISTS "Authenticated users can view health history" ON public.deal_health_history;
DROP POLICY IF EXISTS "Users see own deal health history" ON public.deal_health_history;

CREATE POLICY "deal_health_history_select_owner_or_manager"
ON public.deal_health_history FOR SELECT TO authenticated
USING (
  owner_id = public.get_current_salesperson_id()
  OR public.is_admin_or_manager(auth.uid())
);

-- ---- deal_probability_scores (dono via sale_id) ----
DROP POLICY IF EXISTS "Authenticated read deal scores" ON public.deal_probability_scores;

CREATE POLICY "deal_probability_scores_select_owner_or_manager"
ON public.deal_probability_scores FOR SELECT TO authenticated
USING (
  public.is_admin_or_manager(auth.uid())
  OR sale_id IN (
    SELECT s.id FROM public.sales s
    WHERE s.salesperson_id = public.get_current_salesperson_id()
  )
);

-- ---- deal_stage_transitions (dono via sale_id) ----
DROP POLICY IF EXISTS "auth read stage transitions" ON public.deal_stage_transitions;

CREATE POLICY "deal_stage_transitions_select_owner_or_manager"
ON public.deal_stage_transitions FOR SELECT TO authenticated
USING (
  public.is_admin_or_manager(auth.uid())
  OR sale_id IN (
    SELECT s.id FROM public.sales s
    WHERE s.salesperson_id = public.get_current_salesperson_id()
  )
);

-- ---- forecast_snapshots (owner_id nullable = agregado) ----
DROP POLICY IF EXISTS "Allow read for all authenticated users" ON public.forecast_snapshots;
DROP POLICY IF EXISTS fs_read_auth ON public.forecast_snapshots;

CREATE POLICY "forecast_snapshots_select_owner_manager_or_aggregate"
ON public.forecast_snapshots FOR SELECT TO authenticated
USING (
  owner_id IS NULL
  OR owner_id = public.get_current_salesperson_id()
  OR public.is_admin_or_manager(auth.uid())
);

-- ---- forecast_accuracy (dono via snapshot) ----
DROP POLICY IF EXISTS "Allow read for all authenticated users" ON public.forecast_accuracy;
DROP POLICY IF EXISTS fa_read_auth ON public.forecast_accuracy;

CREATE POLICY "forecast_accuracy_select_owner_manager_or_aggregate"
ON public.forecast_accuracy FOR SELECT TO authenticated
USING (
  public.is_admin_or_manager(auth.uid())
  OR snapshot_id IN (
    SELECT fs.id FROM public.forecast_snapshots fs
    WHERE fs.owner_id IS NULL
       OR fs.owner_id = public.get_current_salesperson_id()
  )
);

-- ---- forecast_confidence_scores (owner_id nullable = agregado) ----
DROP POLICY IF EXISTS fcs_read_auth ON public.forecast_confidence_scores;

CREATE POLICY "forecast_confidence_scores_select_owner_manager_or_aggregate"
ON public.forecast_confidence_scores FOR SELECT TO authenticated
USING (
  owner_id IS NULL
  OR owner_id = public.get_current_salesperson_id()
  OR public.is_admin_or_manager(auth.uid())
);

COMMIT;
