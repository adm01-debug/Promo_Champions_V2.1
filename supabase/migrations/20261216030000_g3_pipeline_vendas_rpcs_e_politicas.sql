-- G3 (Pipeline/Vendas): expõe ao app as RPCs que hoje estão órfãs e corrige
-- as políticas/funções que impediam o vendedor comum de usá-las.
--
-- Contexto (evidência: docs/contexto/supabase, coleta de 2026-12-09):
--   1. calculate_deal_risk_score, compute_cohort_retention e
--      compute_customer_health_v2 foram movidas para o schema `private`
--      (migration 20260619144542) e só service_role tem USAGE nele. Logo o app
--      (role authenticated) não consegue chamá-las via /rest/v1/rpc. Sem um
--      wrapper em `public` elas ficam inalcançáveis.
--      Os wrappers abaixo são SECURITY DEFINER (único jeito de atravessar o
--      schema private sem abrir USAGE para authenticated) com search_path
--      fixo, EXECUTE só para authenticated/service_role e checagem de acesso
--      explícita ANTES de delegar — as funções private não checam acesso à
--      venda/conta por conta própria (exceto compute_cohort_retention).
--   2. update_lead_score referencia clients.lead_score, clients.owner_id e
--      clients.created_by, que NÃO existem em produção (clients tem 23 colunas,
--      nenhuma dessas), e usa `client_id` sem qualificar (ambíguo com
--      sales.client_id / activities.client_id). Hoje ela falha sempre. A
--      versão corrigida adiciona clients.lead_score e checa acesso com as
--      mesmas regras da RLS de clients (user_id, carteira ou admin/manager).
--   3. As políticas de buying_committee, ai_sales_insights e
--      pipeline_inspections comparam sales.salesperson_id com auth.uid(), mas
--      salesperson_id guarda salespeople.id (≠ auth.uid(): o vínculo é
--      salespeople.auth_user_id). Na prática só admin/manager enxergava dados.
--      mql_qualifications compara qualified_by (FK para salespeople.id) com
--      auth.uid(), então vendedor comum nem consegue inserir. As políticas
--      abaixo são ADITIVAS (não removem as existentes) e usam
--      get_current_salesperson_id().

-- ---------------------------------------------------------------------------
-- 1. Wrappers públicos das funções movidas para private
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.calculate_deal_risk_score(p_sale_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sp uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.sales s WHERE s.id = p_sale_id AND s.deleted_at IS NULL) THEN
    RAISE EXCEPTION 'sale_not_found' USING ERRCODE = 'no_data_found';
  END IF;

  v_sp := public.get_current_salesperson_id();

  IF NOT public.is_admin_or_manager(auth.uid())
     AND NOT EXISTS (
       SELECT 1 FROM public.sales s
       WHERE s.id = p_sale_id
         AND (s.salesperson_id = v_sp OR s.closer_id = v_sp)
     ) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN private.calculate_deal_risk_score(p_sale_id);
END;
$$;

COMMENT ON FUNCTION public.calculate_deal_risk_score(uuid) IS
  'Wrapper público de private.calculate_deal_risk_score: valida que o chamador é dono/closer da venda ou admin/manager e devolve {score, level, signals, positive_indicators, updated_at}.';

REVOKE ALL ON FUNCTION public.calculate_deal_risk_score(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.calculate_deal_risk_score(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.compute_cohort_retention(_cohort_id uuid, _periods integer DEFAULT 12)
RETURNS TABLE(cohort_period text, period_offset integer, customers integer, retention_pct numeric)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- A função private já restringe ao dono da análise (owner_id) ou admin/manager.
  RETURN QUERY
    SELECT r.cohort_period, r.period_offset, r.customers, r.retention_pct
    FROM private.compute_cohort_retention(_cohort_id, _periods) r;
END;
$$;

COMMENT ON FUNCTION public.compute_cohort_retention(uuid, integer) IS
  'Wrapper público de private.compute_cohort_retention (retenção por cohort de aquisição; o acesso à análise é checado na função private).';

REVOKE ALL ON FUNCTION public.compute_cohort_retention(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compute_cohort_retention(uuid, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.compute_customer_health_v2(_account_id uuid)
RETURNS TABLE(
  account_id uuid,
  health_score integer,
  ticket_factor integer,
  nps_factor integer,
  csat_factor integer,
  usage_factor integer,
  renewal_factor integer,
  recommended_action text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Mesma regra da RLS de accounts: admin/manager ou dono da conta.
  IF NOT public.is_admin_or_manager(auth.uid())
     AND NOT EXISTS (
       SELECT 1 FROM public.accounts a
       WHERE a.id = _account_id
         AND a.owner_id = public.get_current_salesperson_id()
     ) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN QUERY
    SELECT h.account_id, h.health_score, h.ticket_factor, h.nps_factor,
           h.csat_factor, h.usage_factor, h.renewal_factor, h.recommended_action
    FROM private.compute_customer_health_v2(_account_id) h;
END;
$$;

COMMENT ON FUNCTION public.compute_customer_health_v2(uuid) IS
  'Wrapper público de private.compute_customer_health_v2: valida acesso à conta (admin/manager ou dono) e devolve o health score v2 com os fatores.';

REVOKE ALL ON FUNCTION public.compute_customer_health_v2(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compute_customer_health_v2(uuid) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. update_lead_score: coluna que faltava + função corrigida
-- ---------------------------------------------------------------------------

ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS lead_score integer;

COMMENT ON COLUMN public.clients.lead_score IS
  'Score de lead do cliente (10 pts por venda + 5 por atividade + 20 se houve contato nos últimos 7 dias). Calculado por public.update_lead_score.';

CREATE OR REPLACE FUNCTION public.update_lead_score(client_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_score integer;
  v_caller_sp uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  v_caller_sp := public.get_current_salesperson_id();

  -- Mesmas regras da RLS de clients: admin/manager, dono (user_id) ou carteira.
  IF NOT public.is_admin_or_manager(auth.uid())
     AND NOT EXISTS (
       SELECT 1 FROM public.clients c
       WHERE c.id = update_lead_score.client_id
         AND (
           c.user_id = auth.uid()
           OR EXISTS (
             SELECT 1 FROM public.client_portfolio cp
             WHERE cp.client_id = c.id AND cp.salesperson_id = v_caller_sp
           )
         )
     ) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT
    COALESCE((SELECT COUNT(*) FROM public.sales s
              WHERE s.client_id = update_lead_score.client_id AND s.deleted_at IS NULL), 0) * 10
    + COALESCE((SELECT COUNT(*) FROM public.activities a
                WHERE a.client_id = update_lead_score.client_id AND a.deleted_at IS NULL), 0) * 5
    + CASE WHEN EXISTS (SELECT 1 FROM public.activities a
                        WHERE a.client_id = update_lead_score.client_id
                          AND a.deleted_at IS NULL
                          AND a.created_at > now() - interval '7 days')
           THEN 20 ELSE 0 END
  INTO v_score;

  UPDATE public.clients SET lead_score = v_score WHERE id = update_lead_score.client_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_lead_score(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_lead_score(uuid) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Políticas aditivas para o vendedor dono da venda (salespeople.id)
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS "buying_committee_owner_all" ON public.buying_committee;
CREATE POLICY "buying_committee_owner_all" ON public.buying_committee
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.sales s
    WHERE s.id = buying_committee.sale_id
      AND s.salesperson_id = public.get_current_salesperson_id()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.sales s
    WHERE s.id = buying_committee.sale_id
      AND s.salesperson_id = public.get_current_salesperson_id()
  ));

DROP POLICY IF EXISTS "ai_sales_insights_owner_select" ON public.ai_sales_insights;
CREATE POLICY "ai_sales_insights_owner_select" ON public.ai_sales_insights
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.sales s
    WHERE s.id = ai_sales_insights.sale_id
      AND (s.salesperson_id = public.get_current_salesperson_id()
           OR public.is_admin_or_manager(auth.uid()))
  ));

DROP POLICY IF EXISTS "pipeline_inspections_owner_select" ON public.pipeline_inspections;
CREATE POLICY "pipeline_inspections_owner_select" ON public.pipeline_inspections
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.sales s
    WHERE s.id = pipeline_inspections.sale_id
      AND s.salesperson_id = public.get_current_salesperson_id()
  ));

DROP POLICY IF EXISTS "mql_qualifications_owner_all" ON public.mql_qualifications;
CREATE POLICY "mql_qualifications_owner_all" ON public.mql_qualifications
  FOR ALL TO authenticated
  USING (
    qualified_by = public.get_current_salesperson_id()
    OR EXISTS (
      SELECT 1 FROM public.sales s
      WHERE s.id = mql_qualifications.sale_id
        AND s.salesperson_id = public.get_current_salesperson_id()
    )
  )
  WITH CHECK (
    qualified_by = public.get_current_salesperson_id()
    AND (
      sale_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.sales s
        WHERE s.id = mql_qualifications.sale_id
          AND s.salesperson_id = public.get_current_salesperson_id()
      )
    )
  );
