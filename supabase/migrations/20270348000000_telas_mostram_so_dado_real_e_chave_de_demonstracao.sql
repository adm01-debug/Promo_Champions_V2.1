-- types-drift: pre-migration
<<<<<<< HEAD
-- Telas e relatorios mostram so dado real. O administrador pode ligar "mostrar demonstracao" para olhar.
--
-- 1. public.ve_demonstracao(): verdadeiro so para administrador, so no pedido em que a tela manda o
--    cabecalho x-demonstracao, e so em leitura. Gravacao, rotina agendada e funcao publicada nunca veem
--    dado de teste, mesmo com a chave ligada: a foto da corrida, o campeao e a meta saem do dado real.
-- 2. Regra de acesso: venda, comissao, pedido, orcamento, cliente, vendedor, meta e cadencia de teste
--    ficam invisiveis, salvo com a chave ligada. Vale para toda leitura direta das telas e para as
--    vistas que respeitam a regra de quem consulta. Quem esta logado tambem nao grava em registro de
--    teste: a gravacao com retorno e recusada.
-- 3. Relatorios que rodam com o acesso do dono do banco (a regra de acesso nao os alcanca) passam a ler
--    private.sales_visiveis, orders_visiveis e quotes_visiveis.
-- 4. Ranking, medalha, desafio, aposta, batalha, territorio, prazo de atendimento e rotina de follow-up
--    leem so dado real, sempre. Venda de teste nao avisa ninguem nem entra no feed de vitorias.
-- 5. Distribuicao de lead e de carteira nunca escolhe conta de teste, e venda de teste nao e distribuida.
-- 6. Encerrar a corrida: o evento do campeao e gravado antes de a temporada fechar (a trava recusava, e
--    o encerramento sempre falhava). Sem venda real, a temporada fecha sem campeao.
-- 7. O resumo mensal guarda o que e de demonstracao em colunas separadas. Territorio e recalculado; os
--    valores de antes ficam em private.territorios_antes_20270348.
--
-- Nada e apagado. Rollback: DROP das politicas "So dado real, salvo demonstracao ligada"; recriar as
-- funcoes, os gatilhos, a vista race_leaderboard_view, a materializada e competitive_ranking do
-- schema.sql anterior; devolver os territorios da tabela acima.
=======
-- Telas e relatorios mostram so dado real. O administrador pode ligar "mostrar demonstracao" para si.
--
-- 1. public.ve_demonstracao(): verdadeiro so para administrador que ligou a chave. A chave e por pessoa.
-- 2. Regra de acesso: venda, comissao, pedido, orcamento, cliente, vendedor e meta com a marca de teste
--    ficam invisiveis, salvo com a chave ligada. Vale para toda leitura direta das telas e para as
--    vistas que respeitam a regra de quem consulta.
-- 3. Relatorios que rodam com o acesso do dono do banco (a regra de acesso nao os alcanca) passam a ler
--    private.sales_visiveis, orders_visiveis e quotes_visiveis.
-- 4. Ranking, medalha, desafio, aposta, territorio, prazo de atendimento e rotina de follow-up leem so
--    dado real, com a chave ligada ou nao.
-- 5. O resumo mensal guarda o que e de demonstracao em colunas separadas.
--
-- Nada e apagado. Rollback: DROP das politicas "So dado real, salvo demonstracao ligada"; recriar as
-- funcoes, a vista race_leaderboard_view, a materializada e competitive_ranking do schema.sql anterior.
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)

BEGIN;
SET LOCAL lock_timeout = '10s';

-- ------------------------------------------------------------------ 1. a chave
<<<<<<< HEAD
=======
CREATE TABLE IF NOT EXISTS private.demonstracao_ligada (
  user_id   uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  ligada_em timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE private.demonstracao_ligada IS 'Administradores que estao vendo os dados de demonstracao. Linha existe = chave ligada.';
ALTER TABLE private.demonstracao_ligada ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.demonstracao_ligada FROM PUBLIC, anon, authenticated;

>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
CREATE OR REPLACE FUNCTION public.ve_demonstracao()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
<<<<<<< HEAD
  SELECT COALESCE(NULLIF(current_setting('request.headers', true), '')::jsonb ->> 'x-demonstracao', '') = '1'
     AND current_setting('transaction_read_only') = 'on'
     AND public.has_role(auth.uid(), 'admin'::public.app_role)
$$;
COMMENT ON FUNCTION public.ve_demonstracao() IS 'Verdadeiro so para administrador, em leitura, quando a tela pede com o cabecalho x-demonstracao. Nunca em gravacao.';
=======
  SELECT EXISTS (SELECT 1 FROM private.demonstracao_ligada d WHERE d.user_id = auth.uid())
     AND public.has_role(auth.uid(), 'admin'::public.app_role)
$$;
COMMENT ON FUNCTION public.ve_demonstracao() IS 'Verdadeiro so para administrador com a chave "mostrar demonstracao" ligada.';

CREATE OR REPLACE FUNCTION public.demonstracao_definir(p_ligada boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Só o administrador pode mostrar os dados de demonstração.' USING ERRCODE = '42501';
  END IF;
  IF p_ligada THEN
    INSERT INTO private.demonstracao_ligada (user_id) VALUES (auth.uid()) ON CONFLICT (user_id) DO NOTHING;
  ELSE
    DELETE FROM private.demonstracao_ligada WHERE user_id = auth.uid();
  END IF;
  RETURN COALESCE(p_ligada, false);
END;
$$;
COMMENT ON FUNCTION public.demonstracao_definir(boolean) IS 'Liga ou desliga, para quem chama, a exibicao dos dados de demonstracao. So administrador.';
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)

-- ------------------------------------------------------------------ 2. regra de acesso
CREATE OR REPLACE FUNCTION public.vendedor_e_de_teste(p_vendedor uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = p_vendedor AND s.eh_teste)
$$;
COMMENT ON FUNCTION public.vendedor_e_de_teste(uuid) IS 'Usada pela regra de acesso das metas: a conta de teste fica invisivel para quem consulta.';

<<<<<<< HEAD
CREATE OR REPLACE FUNCTION public.cadencia_e_de_teste(p_sale_id uuid, p_quote_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.sales s WHERE s.id = p_sale_id AND s.eh_teste)
      OR EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = p_quote_id AND q.eh_teste)
$$;
COMMENT ON FUNCTION public.cadencia_e_de_teste(uuid, uuid) IS 'Usada pela regra de acesso das cadencias: a de venda ou de orcamento de teste fica invisivel para quem consulta.';

=======
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
DROP POLICY IF EXISTS "So dado real, salvo demonstracao ligada" ON public.sales;
CREATE POLICY "So dado real, salvo demonstracao ligada" ON public.sales AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT eh_teste OR (SELECT public.ve_demonstracao()));
DROP POLICY IF EXISTS "So dado real, salvo demonstracao ligada" ON public.commissions;
CREATE POLICY "So dado real, salvo demonstracao ligada" ON public.commissions AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT eh_teste OR (SELECT public.ve_demonstracao()));
DROP POLICY IF EXISTS "So dado real, salvo demonstracao ligada" ON public.orders;
CREATE POLICY "So dado real, salvo demonstracao ligada" ON public.orders AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT eh_teste OR (SELECT public.ve_demonstracao()));
DROP POLICY IF EXISTS "So dado real, salvo demonstracao ligada" ON public.quotes;
CREATE POLICY "So dado real, salvo demonstracao ligada" ON public.quotes AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT eh_teste OR (SELECT public.ve_demonstracao()));
DROP POLICY IF EXISTS "So dado real, salvo demonstracao ligada" ON public.clients;
CREATE POLICY "So dado real, salvo demonstracao ligada" ON public.clients AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT eh_teste OR (SELECT public.ve_demonstracao()));
DROP POLICY IF EXISTS "So dado real, salvo demonstracao ligada" ON public.salespeople;
CREATE POLICY "So dado real, salvo demonstracao ligada" ON public.salespeople AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT eh_teste OR auth_user_id = (SELECT auth.uid()) OR (SELECT public.ve_demonstracao()));
DROP POLICY IF EXISTS "So dado real, salvo demonstracao ligada" ON public.sales_goals;
CREATE POLICY "So dado real, salvo demonstracao ligada" ON public.sales_goals AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT public.vendedor_e_de_teste(salesperson_id) OR (SELECT public.ve_demonstracao()));
<<<<<<< HEAD
DROP POLICY IF EXISTS "So dado real, salvo demonstracao ligada" ON public.prospect_cadences;
CREATE POLICY "So dado real, salvo demonstracao ligada" ON public.prospect_cadences AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT public.cadencia_e_de_teste(sale_id, quote_id) OR (SELECT public.ve_demonstracao()));
=======
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)

-- ------------------------------------------------------------------ 3. relatorios com acesso do dono
CREATE OR REPLACE VIEW private.sales_visiveis AS
SELECT * FROM public.sales WHERE NOT eh_teste OR (SELECT public.ve_demonstracao());
CREATE OR REPLACE VIEW private.orders_visiveis AS
SELECT * FROM public.orders WHERE NOT eh_teste OR (SELECT public.ve_demonstracao());
CREATE OR REPLACE VIEW private.quotes_visiveis AS
SELECT * FROM public.quotes WHERE NOT eh_teste OR (SELECT public.ve_demonstracao());
CREATE OR REPLACE VIEW private.prospect_cadences_visiveis AS
SELECT * FROM public.prospect_cadences pc
 WHERE (SELECT public.ve_demonstracao())
<<<<<<< HEAD
    OR NOT public.cadencia_e_de_teste(pc.sale_id, pc.quote_id);
=======
    OR NOT EXISTS (SELECT 1 FROM public.sales s WHERE s.id = pc.sale_id AND s.eh_teste);
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
CREATE OR REPLACE VIEW private.sales_reais AS
SELECT * FROM public.sales WHERE NOT eh_teste;
CREATE OR REPLACE VIEW private.quotes_reais AS
SELECT * FROM public.quotes WHERE NOT eh_teste;
COMMENT ON VIEW private.sales_visiveis IS 'Vendas que quem consulta pode ver: as reais e, para o administrador com a chave ligada, as de demonstracao. Todo relatorio com acesso do dono le daqui.';
COMMENT ON VIEW private.orders_visiveis IS 'Pedidos que quem consulta pode ver. Ver private.sales_visiveis.';
COMMENT ON VIEW private.quotes_visiveis IS 'Orcamentos que quem consulta pode ver. Ver private.sales_visiveis.';
<<<<<<< HEAD
COMMENT ON VIEW private.prospect_cadences_visiveis IS 'Cadencias cuja venda e cujo orcamento quem consulta pode ver. Ver private.sales_visiveis.';
=======
COMMENT ON VIEW private.prospect_cadences_visiveis IS 'Cadencias cuja venda quem consulta pode ver. Ver private.sales_visiveis.';
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
COMMENT ON VIEW private.sales_reais IS 'Vendas sem marca de teste, com a chave ligada ou nao. Ranking, premio e rotina leem daqui.';
COMMENT ON VIEW private.quotes_reais IS 'Orcamentos sem marca de teste, com a chave ligada ou nao.';
REVOKE ALL ON private.sales_visiveis, private.orders_visiveis, private.quotes_visiveis, private.prospect_cadences_visiveis, private.sales_reais, private.quotes_reais FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.compute_cohort_retention(_cohort_id uuid, _periods integer DEFAULT 12)
 RETURNS TABLE(cohort_period text, period_offset integer, customers integer, retention_pct numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _c RECORD;
  _trunc TEXT;
BEGIN
  SELECT * INTO _c FROM public.cohort_analyses
    WHERE id = _cohort_id AND (owner_id = auth.uid() OR is_admin_or_manager(auth.uid()));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cohort não encontrado ou sem permissão';
  END IF;

  _trunc := CASE _c.period_type
    WHEN 'week' THEN 'week'
    WHEN 'quarter' THEN 'quarter'
    ELSE 'month'
  END;

  RETURN QUERY EXECUTE format($f$
    WITH cohorts AS (
      SELECT
        client_name,
        date_trunc(%L, MIN(created_at)) AS first_period
      FROM private.sales_visiveis
      WHERE status = 'completed'
      GROUP BY client_name
    ),
    activity AS (
      SELECT
        c.first_period,
        date_trunc(%L, s.created_at) AS active_period,
        s.client_name
      FROM cohorts c
      JOIN private.sales_visiveis s ON s.client_name = c.client_name
      WHERE s.status = 'completed'
    ),
    cohort_size AS (
      SELECT first_period, COUNT(DISTINCT client_name)::INT AS total
      FROM cohorts GROUP BY first_period
    )
    SELECT
      to_char(a.first_period, 'YYYY-MM-DD') AS cohort_period,
      EXTRACT(epoch FROM (a.active_period - a.first_period))::INT / CASE %L WHEN 'week' THEN 604800 WHEN 'quarter' THEN 7776000 ELSE 2592000 END AS period_offset,
      COUNT(DISTINCT a.client_name)::INT AS customers,
      ROUND(100.0 * COUNT(DISTINCT a.client_name)::NUMERIC / NULLIF(cs.total,0), 1) AS retention_pct
    FROM activity a
    JOIN cohort_size cs ON cs.first_period = a.first_period
    WHERE a.first_period >= now() - ($1 * INTERVAL '1 month')
    GROUP BY a.first_period, a.active_period, cs.total
    ORDER BY a.first_period DESC, period_offset ASC
  $f$, _trunc, _trunc, _trunc) USING _periods;
END;
$function$;

CREATE OR REPLACE FUNCTION public.comercial_desconto_fila(p_status text DEFAULT 'pending'::text)
 RETURNS TABLE(request_id uuid, quote_id uuid, orcamento text, cliente text, vendedor text, status text, percentual_pedido numeric, percentual_concedido numeric, alcada_percentual numeric, alcada_origem text, valor_original numeric, valor_pedido numeric, custo_total numeric, margem_valor numeric, margem_percentual numeric, abaixo_de_2x_custo boolean, justificativa text, solicitado_em timestamp with time zone, expira_em timestamp with time zone, horas_restantes numeric, decidido_em timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT r.id,
         r.quote_id,
         COALESCE(q.quote_number, q.title) AS orcamento,
         COALESCE(q.client_name, r.deal_name) AS cliente,
         COALESCE(s.name, 'Vendedor nao identificado') AS vendedor,
         r.status,
         r.percentual_pedido,
         r.percentual_concedido,
         r.alcada_percentual,
         r.alcada_origem,
         r.original_value,
         r.requested_value,
         r.custo_total,
         r.margem_valor,
         r.margem_percentual,
         r.abaixo_de_2x_custo,
         r.justification,
         r.created_at,
         r.expires_at,
         ROUND(GREATEST(EXTRACT(EPOCH FROM (r.expires_at - now())) / 3600.0, 0), 2) AS horas_restantes,
         r.resolved_at
  FROM public.approval_requests r
  LEFT JOIN private.quotes_visiveis q ON q.id = r.quote_id
  LEFT JOIN public.salespeople s ON s.id = q.created_by
  WHERE r.quote_id IS NOT NULL
    -- pedido de desconto de orcamento que a pessoa nao pode ver fica fora da fila
    AND (q.id IS NOT NULL OR NOT EXISTS (SELECT 1 FROM public.quotes t WHERE t.id = r.quote_id))
    AND (p_status IS NULL OR p_status = 'all' OR r.status = p_status)
  ORDER BY (r.status = 'pending') DESC, r.created_at DESC
  LIMIT 200;
END;
$function$;

CREATE OR REPLACE FUNCTION public.compute_forecast_rollup(_horizon_days integer DEFAULT 90)
 RETURNS TABLE(category forecast_category, deal_count integer, total_amount numeric, weighted_amount numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  WITH weights AS (
    SELECT * FROM (VALUES
      ('commit'::forecast_category, 0.90),
      ('best_case'::forecast_category, 0.60),
      ('pipeline'::forecast_category, 0.25),
      ('omitted'::forecast_category, 0.0),
      ('closed'::forecast_category, 1.0)
    ) AS t(c, w)
  )
  SELECT
    s.forecast_category,
    COUNT(*)::integer,
    COALESCE(SUM(s.amount), 0)::numeric,
    COALESCE(SUM(s.amount * w.w), 0)::numeric
  FROM private.sales_visiveis s
  LEFT JOIN weights w ON w.c = s.forecast_category
  WHERE s.created_at >= now() - (_horizon_days || ' days')::interval
    AND s.forecast_category IS NOT NULL
    AND (is_admin_or_manager(auth.uid()) OR s.salesperson_id = get_current_salesperson_id())
  GROUP BY s.forecast_category
  ORDER BY s.forecast_category;
END;
$function$;

CREATE OR REPLACE FUNCTION public.compute_salesperson_retention_cohort(_months_back integer DEFAULT 12)
 RETURNS TABLE(cohort_month date, cohort_size integer, month_offset integer, retained integer, retention_pct numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH first_won AS (
    SELECT
      s.salesperson_id,
      date_trunc('month', MIN(s.created_at) AT TIME ZONE 'America/Sao_Paulo')::date AS cohort_month
    FROM private.sales_visiveis s
    WHERE s.status IN ('completed', 'won', 'closed') AND s.salesperson_id IS NOT NULL
    GROUP BY s.salesperson_id
  ),
  cohort_sizes AS (
    SELECT cohort_month, COUNT(*)::int AS cohort_size
    FROM first_won
    GROUP BY cohort_month
  ),
  activity AS (
    SELECT DISTINCT
      fw.cohort_month,
      fw.salesperson_id,
      (EXTRACT(YEAR FROM AGE(date_trunc('month', s.created_at AT TIME ZONE 'America/Sao_Paulo'), fw.cohort_month))::int * 12 +
       EXTRACT(MONTH FROM AGE(date_trunc('month', s.created_at AT TIME ZONE 'America/Sao_Paulo'), fw.cohort_month))::int) AS month_offset
    FROM first_won fw
    JOIN private.sales_visiveis s
      ON s.salesperson_id = fw.salesperson_id
     AND s.status IN ('completed', 'won', 'closed')
     AND s.created_at >= fw.cohort_month
  ),
  retained_counts AS (
    SELECT cohort_month, month_offset, COUNT(*)::int AS retained
    FROM activity
    WHERE month_offset BETWEEN 0 AND 11
    GROUP BY cohort_month, month_offset
  )
  SELECT
    cs.cohort_month,
    cs.cohort_size,
    rc.month_offset,
    rc.retained,
    ROUND((rc.retained::numeric / NULLIF(cs.cohort_size, 0)) * 100, 1) AS retention_pct
  FROM cohort_sizes cs
  JOIN retained_counts rc USING (cohort_month)
  WHERE cs.cohort_month >= (date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') - (_months_back || ' months')::interval)::date
  ORDER BY cs.cohort_month DESC, rc.month_offset ASC;
$function$;

CREATE OR REPLACE FUNCTION public.get_ab_test_results(_ab_test_id uuid)
 RETURNS TABLE(variant text, cadence_name text, enrolled integer, completed integer, replied integer, converted integer, reply_rate numeric, conversion_rate numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  WITH test AS (
    SELECT id, variant_a_id, variant_b_id FROM public.cadence_ab_tests WHERE id = _ab_test_id
  ),
  base AS (
    SELECT 'a'::TEXT AS variant, (SELECT variant_a_id FROM test) AS cad_id
    UNION ALL
    SELECT 'b'::TEXT AS variant, (SELECT variant_b_id FROM test) AS cad_id
  ),
  stats AS (
    SELECT
      a.variant,
      COUNT(DISTINCT pc.id)::INT AS enrolled,
      COUNT(DISTINCT pc.id) FILTER (WHERE pc.status = 'completed')::INT AS completed,
      COUNT(DISTINCT ci.deal_id)::INT AS replied,
      COUNT(DISTINCT s.id) FILTER (WHERE s.deal_status = 'completed')::INT AS converted
    FROM public.cadence_ab_assignments a
    JOIN private.prospect_cadences_visiveis pc ON pc.id = a.prospect_cadence_id
    LEFT JOIN public.channel_interactions ci ON ci.deal_id = pc.sale_id AND ci.direction = 'inbound' AND ci.created_at >= pc.started_at
    LEFT JOIN private.sales_visiveis s ON s.id = pc.sale_id
    WHERE a.ab_test_id = _ab_test_id
    GROUP BY a.variant
  )
  SELECT
    b.variant,
    c.name,
    COALESCE(s.enrolled, 0),
    COALESCE(s.completed, 0),
    COALESCE(s.replied, 0),
    COALESCE(s.converted, 0),
    CASE WHEN COALESCE(s.enrolled, 0) > 0
      THEN ROUND((COALESCE(s.replied, 0)::NUMERIC / s.enrolled::NUMERIC) * 100, 1)
      ELSE 0 END,
    CASE WHEN COALESCE(s.enrolled, 0) > 0
      THEN ROUND((COALESCE(s.converted, 0)::NUMERIC / s.enrolled::NUMERIC) * 100, 1)
      ELSE 0 END
  FROM base b
  LEFT JOIN public.cadences c ON c.id = b.cad_id
  LEFT JOIN stats s ON s.variant = b.variant
  ORDER BY b.variant;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_cadence_metrics(_cadence_id uuid DEFAULT NULL::uuid, _days integer DEFAULT 30)
 RETURNS TABLE(cadence_id uuid, cadence_name text, total_enrolled integer, active_count integer, paused_count integer, completed_count integer, cancelled_count integer, auto_paused_count integer, total_tasks integer, tasks_completed integer, tasks_skipped integer, completion_rate numeric, reply_rate numeric, conversion_rate numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  WITH base AS (
    SELECT c.id, c.name
    FROM public.cadences c
    WHERE _cadence_id IS NULL OR c.id = _cadence_id
  ),
  enrollments AS (
    SELECT
      pc.cadence_id,
      COUNT(*)::INT AS total,
      COUNT(*) FILTER (WHERE pc.status = 'active')::INT AS active,
      COUNT(*) FILTER (WHERE pc.status = 'paused')::INT AS paused,
      COUNT(*) FILTER (WHERE pc.status = 'completed')::INT AS completed,
      COUNT(*) FILTER (WHERE pc.status = 'cancelled')::INT AS cancelled,
      COUNT(*) FILTER (WHERE pc.paused_reason LIKE 'response_detected%')::INT AS auto_paused
    FROM private.prospect_cadences_visiveis pc
    WHERE pc.created_at >= now() - (_days || ' days')::INTERVAL
    GROUP BY pc.cadence_id
  ),
  tasks AS (
    SELECT
      pc.cadence_id,
      COUNT(ct.*)::INT AS total_t,
      COUNT(ct.*) FILTER (WHERE ct.status = 'completed')::INT AS completed_t,
      COUNT(ct.*) FILTER (WHERE ct.status = 'skipped')::INT AS skipped_t
    FROM public.cadence_tasks ct
    JOIN private.prospect_cadences_visiveis pc ON pc.id = ct.prospect_cadence_id
    WHERE pc.created_at >= now() - (_days || ' days')::INTERVAL
    GROUP BY pc.cadence_id
  ),
  responses AS (
    SELECT
      pc.cadence_id,
      COUNT(DISTINCT pc.sale_id)::INT AS replied
    FROM private.prospect_cadences_visiveis pc
    JOIN public.channel_interactions ci ON ci.deal_id = pc.sale_id
    WHERE ci.direction = 'inbound'
      AND ci.created_at >= pc.started_at
      AND pc.created_at >= now() - (_days || ' days')::INTERVAL
    GROUP BY pc.cadence_id
  ),
  conversions AS (
    SELECT
      pc.cadence_id,
      COUNT(DISTINCT pc.sale_id)::INT AS converted
    FROM private.prospect_cadences_visiveis pc
    JOIN private.sales_visiveis s ON s.id = pc.sale_id
    WHERE s.deal_status = 'completed'
      AND pc.created_at >= now() - (_days || ' days')::INTERVAL
    GROUP BY pc.cadence_id
  )
  SELECT
    b.id,
    b.name,
    COALESCE(e.total, 0),
    COALESCE(e.active, 0),
    COALESCE(e.paused, 0),
    COALESCE(e.completed, 0),
    COALESCE(e.cancelled, 0),
    COALESCE(e.auto_paused, 0),
    COALESCE(t.total_t, 0),
    COALESCE(t.completed_t, 0),
    COALESCE(t.skipped_t, 0),
    CASE WHEN COALESCE(t.total_t, 0) > 0
      THEN ROUND((t.completed_t::NUMERIC / t.total_t::NUMERIC) * 100, 1)
      ELSE 0 END,
    CASE WHEN COALESCE(e.total, 0) > 0
      THEN ROUND((COALESCE(r.replied, 0)::NUMERIC / e.total::NUMERIC) * 100, 1)
      ELSE 0 END,
    CASE WHEN COALESCE(e.total, 0) > 0
      THEN ROUND((COALESCE(cv.converted, 0)::NUMERIC / e.total::NUMERIC) * 100, 1)
      ELSE 0 END
  FROM base b
  LEFT JOIN enrollments e ON e.cadence_id = b.id
  LEFT JOIN tasks t ON t.cadence_id = b.id
  LEFT JOIN responses r ON r.cadence_id = b.id
  LEFT JOIN conversions cv ON cv.cadence_id = b.id
  ORDER BY COALESCE(e.total, 0) DESC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_client_purchase_heatmap(_client_id uuid DEFAULT NULL::uuid, _months integer DEFAULT 24)
 RETURNS TABLE(client_id uuid, client_name text, month_start date, salesperson_id uuid, salesperson_name text, is_current_user boolean, deal_count bigint, revenue numeric, won_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _sp_id uuid := public.get_current_salesperson_id();
  _is_privileged boolean := public.has_role(_uid, 'admin') OR public.has_role(_uid, 'manager');
  _start date := (date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') - (_months || ' months')::interval)::date;
BEGIN
  RETURN QUERY
  SELECT
    c.id AS client_id,
    c.name AS client_name,
    date_trunc('month', s.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS month_start,
    s.salesperson_id,
    sp.name AS salesperson_name,
    (_sp_id IS NOT NULL AND s.salesperson_id = _sp_id) AS is_current_user,
    COUNT(*)::bigint AS deal_count,
    COALESCE(SUM(s.amount), 0)::numeric AS revenue,
    COUNT(*) FILTER (WHERE s.status IN ('completed', 'won', 'closed'))::bigint AS won_count
  FROM private.sales_visiveis s
  JOIN public.clients c ON c.name = s.client_name
  LEFT JOIN public.salespeople sp ON sp.id = s.salesperson_id
  WHERE s.created_at >= _start
    AND (_client_id IS NULL OR c.id = _client_id)
    AND (
      _is_privileged
      OR EXISTS (
        SELECT 1 FROM private.sales_visiveis s2
        WHERE s2.client_name = c.name AND s2.salesperson_id = _sp_id
      )
    )
  GROUP BY c.id, c.name, date_trunc('month', s.created_at AT TIME ZONE 'America/Sao_Paulo'), s.salesperson_id, sp.name
  ORDER BY month_start DESC, revenue DESC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_client_seasonality(_client_id uuid, _months integer DEFAULT 24)
 RETURNS TABLE(year double precision, month double precision, quotes_count bigint, total_revenue numeric, avg_ticket numeric)
 LANGUAGE plpgsql
<<<<<<< HEAD
 STABLE SECURITY DEFINER
=======
 SECURITY DEFINER
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
 SET search_path TO 'public'
AS $function$
BEGIN
    RETURN QUERY
    SELECT 
        EXTRACT(YEAR FROM q.created_at)::double precision as year,
        EXTRACT(MONTH FROM q.created_at)::double precision as month,
        COUNT(q.id)::BIGINT as quotes_count,
        SUM(q.total_value)::NUMERIC as total_revenue,
        AVG(q.total_value)::NUMERIC as avg_ticket
    FROM private.quotes_visiveis q
    WHERE q.client_id = _client_id
    AND q.created_at >= NOW() - (_months || ' months')::INTERVAL
    GROUP BY 1, 2
    ORDER BY 1 DESC, 2 DESC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_client_top_products(_client_id uuid, _limit integer DEFAULT 5)
 RETURNS TABLE(product_id uuid, product_name text, total_quantity bigint, total_revenue numeric)
 LANGUAGE plpgsql
<<<<<<< HEAD
 STABLE SECURITY DEFINER
=======
 SECURITY DEFINER
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
 SET search_path TO 'public'
AS $function$
BEGIN
    RETURN QUERY
    SELECT 
        qi.product_id,
        p.name as product_name,
        SUM(qi.quantity)::BIGINT as total_quantity,
        SUM(qi.unit_price * qi.quantity)::NUMERIC as total_revenue
    FROM private.quotes_visiveis q
    JOIN public.quote_items qi ON q.id = qi.quote_id
    JOIN public.products p ON qi.product_id = p.id
    WHERE q.client_id = _client_id
    AND q.status = 'approved'
    GROUP BY qi.product_id, p.name
    ORDER BY total_revenue DESC
    LIMIT _limit;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_engagement_leaderboard(_limit integer DEFAULT 20)
 RETURNS TABLE(sale_id uuid, client_name text, score integer, tier text, open_rate numeric, click_rate numeric, reply_rate numeric, total_sent integer, recency_days integer, salesperson_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT 
    e.sale_id,
    s.client_name,
    e.score,
    e.tier,
    e.open_rate,
    e.click_rate,
    e.reply_rate,
    e.total_sent,
    e.recency_days,
    s.salesperson_id
  FROM public.email_engagement_scores e
  JOIN private.sales_visiveis s ON s.id = e.sale_id
  LEFT JOIN public.salespeople sp ON sp.id = s.salesperson_id
  WHERE 
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'manager')
    OR sp.auth_user_id = auth.uid()
  ORDER BY e.score DESC, e.last_calculated_at DESC
  LIMIT GREATEST(1, LEAST(_limit, 100));
$function$;

CREATE OR REPLACE FUNCTION public.get_industry_benchmark_stats(_company_ids uuid[], _days integer DEFAULT 180)
 RETURNS TABLE(metric_name text, industry_avg numeric, unit text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH parametros AS (
    SELECT
      now() - make_interval(days => GREATEST(COALESCE(_days, 180), 1)) AS inicio,
      GREATEST(COALESCE(_days, 180), 1) / 30.0 AS meses
  ),
  empresas AS (
    SELECT DISTINCT id FROM unnest(COALESCE(_company_ids, '{}'::uuid[])) AS id
    WHERE id IS NOT NULL
  ),
  volume_por_cliente AS (
    SELECT q.client_id, SUM(qi.quantity)::numeric AS unidades
    FROM private.quotes_visiveis q
    JOIN public.quote_items qi ON qi.quote_id = q.id
    JOIN empresas e ON e.id = q.client_id
    CROSS JOIN parametros p
    WHERE q.created_at >= p.inicio
      AND q.deleted_at IS NULL
    GROUP BY q.client_id
  ),
  conversao AS (
    SELECT
      COUNT(*) FILTER (WHERE q.sale_id IS NOT NULL)::numeric
        * 100 / NULLIF(COUNT(*), 0) AS pct
    FROM private.quotes_visiveis q
    JOIN empresas e ON e.id = q.client_id
    CROSS JOIN parametros p
    WHERE q.created_at >= p.inicio
      AND q.deleted_at IS NULL
  ),
  pedidos_por_cliente AS (
    SELECT o.client_id, COUNT(*)::numeric / (SELECT meses FROM parametros) AS por_mes
    FROM private.orders_visiveis o
    JOIN empresas e ON e.id = o.client_id
    CROSS JOIN parametros p
    WHERE o.created_at >= p.inicio
    GROUP BY o.client_id
  ),
  satisfacao AS (
    SELECT AVG(n.score)::numeric AS media
    FROM public.nps_surveys n
    JOIN private.sales_visiveis s ON s.id = n.sale_id
    JOIN empresas e ON e.id = s.client_id
    CROSS JOIN parametros p
    WHERE n.score IS NOT NULL
      AND COALESCE(n.responded_at, n.created_at) >= p.inicio
  )
  SELECT m.metric_name, round(m.valor, 2) AS industry_avg, m.unit
  FROM (
    SELECT 'Volume'::text      AS metric_name,
           (SELECT AVG(unidades) FROM volume_por_cliente) AS valor,
           'un'::text          AS unit,
           1                   AS ordem
    UNION ALL
    SELECT 'Conversão'::text, (SELECT pct FROM conversao), '%'::text, 2
    UNION ALL
    SELECT 'Frequência'::text, (SELECT AVG(por_mes) FROM pedidos_por_cliente),
           'ped/mês'::text, 3
    UNION ALL
    SELECT 'Satisfação'::text, (SELECT media FROM satisfacao), 'NPS 0-10'::text, 4
  ) m
  WHERE m.valor IS NOT NULL
  ORDER BY m.ordem;
$function$;

CREATE OR REPLACE FUNCTION public.get_industry_seasonality(_company_ids uuid[], _months integer DEFAULT 24)
 RETURNS TABLE(year double precision, month double precision, avg_quotes_per_company numeric, avg_revenue_per_company numeric, companies_active bigint)
 LANGUAGE plpgsql
<<<<<<< HEAD
 STABLE SECURITY DEFINER
=======
 SECURITY DEFINER
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
 SET search_path TO 'public'
AS $function$
BEGIN
    RETURN QUERY
    WITH monthly_stats AS (
        SELECT 
            EXTRACT(YEAR FROM q.created_at) as yr,
            EXTRACT(MONTH FROM q.created_at) as mon,
            q.client_id,
            COUNT(q.id) as q_count,
            SUM(q.total_value) as total_rev
        FROM private.quotes_visiveis q
        WHERE q.client_id = ANY(_company_ids)
        AND q.created_at >= NOW() - (_months || ' months')::INTERVAL
        GROUP BY 1, 2, 3
    )
    SELECT 
        yr::double precision as year,
        mon::double precision as month,
        AVG(q_count)::NUMERIC as avg_quotes_per_company,
        AVG(total_rev)::NUMERIC as avg_revenue_per_company,
        COUNT(DISTINCT client_id)::BIGINT as companies_active
    FROM monthly_stats
    GROUP BY 1, 2
    ORDER BY 1 DESC, 2 DESC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_industry_top_products(_company_ids uuid[], _days integer DEFAULT 90, _limit integer DEFAULT 5)
 RETURNS TABLE(product_id uuid, product_name text, total_sales bigint, growth_rate numeric)
 LANGUAGE plpgsql
<<<<<<< HEAD
 STABLE SECURITY DEFINER
=======
 SECURITY DEFINER
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
 SET search_path TO 'public'
AS $function$
BEGIN
    RETURN QUERY
    WITH cur AS (
        SELECT qi.product_id, COUNT(qi.id)::BIGINT AS sales_now
        FROM private.quotes_visiveis q
        JOIN public.quote_items qi ON q.id = qi.quote_id
        WHERE q.client_id = ANY(_company_ids)
        AND q.created_at >= NOW() - (_days || ' days')::INTERVAL
        AND q.status = 'approved'
        GROUP BY qi.product_id
    ),
    prev AS (
        SELECT qi.product_id, COUNT(qi.id)::BIGINT AS sales_prev
        FROM private.quotes_visiveis q
        JOIN public.quote_items qi ON q.id = qi.quote_id
        WHERE q.client_id = ANY(_company_ids)
        AND q.created_at >= NOW() - (2 * _days || ' days')::INTERVAL
        AND q.created_at <  NOW() - (_days || ' days')::INTERVAL
        AND q.status = 'approved'
        GROUP BY qi.product_id
    )
    SELECT
        c.product_id,
        p.name as product_name,
        c.sales_now as total_sales,
        CASE
            WHEN COALESCE(pr.sales_prev, 0) > 0
            THEN ROUND(((c.sales_now - pr.sales_prev)::NUMERIC / pr.sales_prev) * 100, 1)
            ELSE 0::NUMERIC
        END as growth_rate
    FROM cur c
    JOIN public.products p ON c.product_id = p.id
    LEFT JOIN prev pr ON pr.product_id = c.product_id
    ORDER BY total_sales DESC
    LIMIT _limit;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_purchase_intelligence_summary(_client_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _sp_id uuid := public.get_current_salesperson_id();
  _is_privileged boolean := public.has_role(_uid, 'admin') OR public.has_role(_uid, 'manager');
  _client_name text;
  _result jsonb;
  _total_purchases int;
  _total_revenue numeric;
  _avg_ticket numeric;
  _last_date timestamptz;
  _avg_cycle numeric;
  _share_me numeric;
  _share_others numeric;
  _top_competitor jsonb;
  _predicted_next date;
BEGIN
  SELECT name INTO _client_name FROM public.clients WHERE id = _client_id;
  IF _client_name IS NULL THEN
    RETURN jsonb_build_object('error', 'client_not_found');
  END IF;

  -- access check
  IF NOT _is_privileged THEN
    IF NOT EXISTS (
      SELECT 1 FROM private.sales_visiveis WHERE client_name = _client_name AND salesperson_id = _sp_id
    ) THEN
      RETURN jsonb_build_object('error', 'forbidden');
    END IF;
  END IF;

  SELECT
    COUNT(*)::int,
    COALESCE(SUM(amount), 0)::numeric,
    COALESCE(AVG(amount), 0)::numeric,
    MAX(created_at)
  INTO _total_purchases, _total_revenue, _avg_ticket, _last_date
  FROM private.sales_visiveis
  WHERE client_name = _client_name AND status IN ('completed', 'won', 'closed');

  -- avg cycle (days between consecutive won purchases)
  WITH ordered AS (
    SELECT created_at,
           LAG(created_at) OVER (ORDER BY created_at) AS prev_dt
    FROM private.sales_visiveis
    WHERE client_name = _client_name AND status IN ('completed', 'won', 'closed')
  )
  SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (created_at - prev_dt)) / 86400.0), 0)
  INTO _avg_cycle
  FROM ordered
  WHERE prev_dt IS NOT NULL;

  -- shares (IS DISTINCT FROM cobre salesperson_id NULL e _sp_id NULL)
  SELECT
    CASE WHEN _total_revenue > 0 THEN
      COALESCE(SUM(amount) FILTER (WHERE salesperson_id = _sp_id), 0) / _total_revenue * 100
    ELSE 0 END,
    CASE WHEN _total_revenue > 0 THEN
      COALESCE(SUM(amount) FILTER (WHERE salesperson_id IS DISTINCT FROM _sp_id), 0) / _total_revenue * 100
    ELSE 0 END
  INTO _share_me, _share_others
  FROM private.sales_visiveis
  WHERE client_name = _client_name AND status IN ('completed', 'won', 'closed');

  -- top internal competitor (other salesperson with most revenue)
  SELECT jsonb_build_object(
    'salesperson_id', sp.id,
    'salesperson_name', sp.name,
    'revenue', SUM(s.amount)::numeric,
    'deal_count', COUNT(*)::int
  )
  INTO _top_competitor
  FROM private.sales_visiveis s
  LEFT JOIN public.salespeople sp ON sp.id = s.salesperson_id
  WHERE s.client_name = _client_name
    AND s.status IN ('completed', 'won', 'closed')
    AND (s.salesperson_id IS DISTINCT FROM _sp_id)
  GROUP BY sp.id, sp.name
  ORDER BY SUM(s.amount) DESC NULLS LAST
  LIMIT 1;

  -- naive predicted next purchase = last + avg_cycle
  IF _last_date IS NOT NULL AND _avg_cycle > 0 THEN
    _predicted_next := (_last_date + (_avg_cycle || ' days')::interval)::date;
  END IF;

  _result := jsonb_build_object(
    'client_id', _client_id,
    'client_name', _client_name,
    'total_purchases', _total_purchases,
    'total_revenue', _total_revenue,
    'avg_ticket', _avg_ticket,
    'avg_cycle_days', ROUND(_avg_cycle, 1),
    'last_purchase_date', _last_date,
    'share_with_me_pct', ROUND(_share_me, 1),
    'share_with_others_pct', ROUND(_share_others, 1),
    'top_competitor_internal', _top_competitor,
    'predicted_next_purchase_date', _predicted_next,
    'days_since_last_purchase',
      CASE WHEN _last_date IS NOT NULL
        THEN EXTRACT(EPOCH FROM (now() - _last_date))::int / 86400
        ELSE NULL END,
    'computed_at', now()
  );

  RETURN _result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.pedido_envio_parcial_fila()
 RETURNS TABLE(id uuid, order_id uuid, numero text, cliente text, vendedor text, itens jsonb, motivo text, status text, solicitado_em timestamp with time zone, decidido_em timestamp with time zone, observacao text, pedi_eu boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT e.id, e.order_id, o.order_number, COALESCE(q.client_name, c.name), s.name, e.itens, e.motivo,
         e.status, e.solicitado_em, e.decidido_em, e.observacao, e.solicitado_por = auth.uid()
    FROM public.pedido_envio_parcial e
    JOIN private.orders_visiveis o ON o.id = e.order_id
    LEFT JOIN private.quotes_visiveis q ON q.id = o.quote_id
    LEFT JOIN public.clients c ON c.id = o.client_id
    LEFT JOIN public.salespeople s ON s.id = o.salesperson_id
   ORDER BY (e.status = 'pendente') DESC, e.solicitado_em DESC
   LIMIT 100;
END;
$function$;

CREATE OR REPLACE FUNCTION public.win_rate_breakdown(_dimension text DEFAULT 'category'::text, _days integer DEFAULT 180)
 RETURNS TABLE(segment text, total_deals integer, won_deals integer, lost_deals integer, win_rate numeric, avg_deal_size numeric, total_revenue numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _col text;
BEGIN
  _col := CASE _dimension
    WHEN 'source' THEN 'source'
    WHEN 'product' THEN 'product_name'
    ELSE 'category'
  END;

  RETURN QUERY EXECUTE format($f$
    SELECT
      COALESCE(%I::text, 'unknown'),
      COUNT(*)::integer,
      COUNT(*) FILTER (WHERE status IN ('completed','won','closed'))::integer,
      COUNT(*) FILTER (WHERE status IN ('lost','cancelled'))::integer,
      CASE WHEN COUNT(*) FILTER (WHERE status IN ('completed','won','closed','lost','cancelled')) > 0
        THEN ROUND(100.0 * COUNT(*) FILTER (WHERE status IN ('completed','won','closed'))::numeric
          / NULLIF(COUNT(*) FILTER (WHERE status IN ('completed','won','closed','lost','cancelled')),0), 1)
        ELSE 0 END,
      COALESCE(AVG(amount) FILTER (WHERE status IN ('completed','won','closed')), 0)::numeric,
      COALESCE(SUM(amount) FILTER (WHERE status IN ('completed','won','closed')), 0)::numeric
    FROM private.sales_visiveis
    WHERE created_at >= now() - ($1 || ' days')::interval
      AND (public.is_admin_or_manager(auth.uid()) OR salesperson_id = public.get_current_salesperson_id())
    GROUP BY %I
    ORDER BY 7 DESC
    LIMIT 50
  $f$, _col, _col) USING _days;
END;
$function$;

CREATE OR REPLACE FUNCTION public.alteracao_pedido_listar(p_order_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, order_id uuid, quote_id uuid, numero text, cliente text, vendedor text, itens jsonb, prazo_anterior date, prazo_novo date, outras_mudancas text, valor_anterior numeric, valor_novo numeric, motivo text, status text, solicitado_em timestamp with time zone, aprovada_em timestamp with time zone, encerrada_em timestamp with time zone, pedi_eu boolean, posso_confirmar boolean, posso_cancelar boolean, areas_para_decidir text[], decisoes jsonb, prazo_em timestamp with time zone, atrasada boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid     uuid := auth.uid();
  v_areas   text[] := private.alteracao_pedido_areas_de(auth.uid());
  v_gestao  boolean := public.pode_aprovar_comercial();
  v_vend    uuid := public.get_current_salesperson_id();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  RETURN QUERY
  SELECT a.id, a.order_id, o.quote_id, o.order_number, COALESCE(q.client_name, c.name), s.name, a.itens,
         a.prazo_anterior, a.prazo_novo, a.outras_mudancas, a.valor_anterior, a.valor_novo,
         a.motivo, a.status, a.solicitado_em, a.aprovada_em, a.encerrada_em,
         COALESCE(a.solicitado_por = v_uid, false),
         a.status = 'aguardando_cliente' AND (v_gestao OR COALESCE(o.salesperson_id = v_vend, false)),
         a.status IN ('em_aprovacao', 'aguardando_cliente') AND (v_gestao OR COALESCE(a.solicitado_por = v_uid, false)),
         CASE WHEN a.status = 'em_aprovacao' AND a.solicitado_por IS DISTINCT FROM v_uid
                   AND NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                                    WHERE d.alteracao_id = a.id AND d.aprovador = v_uid)
              THEN ARRAY(SELECT x FROM unnest(v_areas) x
                          WHERE NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                                             WHERE d.alteracao_id = a.id AND d.area = x))
              ELSE '{}'::text[] END,
         COALESCE((SELECT jsonb_agg(jsonb_build_object('area', d.area, 'aprovou', d.aprovou,
                                                       'observacao', d.observacao, 'decidido_em', d.decidido_em)
                                    ORDER BY d.decidido_em)
                     FROM public.alteracao_pedido_decisao d WHERE d.alteracao_id = a.id), '[]'::jsonb),
         a.prazo_em, a.status = 'em_aprovacao' AND now() > a.prazo_em
    FROM public.alteracao_pedido a
    JOIN private.orders_visiveis o ON o.id = a.order_id
    LEFT JOIN private.quotes_visiveis q ON q.id = o.quote_id
    LEFT JOIN public.clients c ON c.id = o.client_id
    LEFT JOIN public.salespeople s ON s.id = o.salesperson_id
   WHERE (p_order_id IS NULL OR a.order_id = p_order_id)
     AND (v_gestao OR cardinality(v_areas) > 0 OR a.solicitado_por = v_uid OR o.salesperson_id = v_vend)
   ORDER BY (a.status IN ('em_aprovacao', 'aguardando_cliente')) DESC, a.solicitado_em DESC
   LIMIT 100;
END;
$function$;

CREATE OR REPLACE VIEW public.race_leaderboard_view AS
 WITH season_metrics AS (
         SELECT rs.id AS season_id,
            rs.role_type,
            rs.start_date,
            rs.end_date,
            rs.goal_amount,
            rc.id AS car_id,
            rc.salesperson_id,
            sp.name AS salesperson_name,
            sp.avatar_url,
            rc.car_number,
            rc.primary_color,
            rc.secondary_color,
            rc.car_style,
            rc.nickname,
            COALESCE(sum(s.amount) FILTER (WHERE (s.deal_status = 'completed'::deal_status)), (0)::numeric) AS sales_value_raw,
            (count(s.id) FILTER (WHERE (s.deal_status = 'completed'::deal_status)))::numeric AS deals_count_raw,
            (count(DISTINCT s.client_name) FILTER (WHERE (s.deal_status = 'completed'::deal_status)))::numeric AS new_clients_raw,
            ( SELECT (count(*))::numeric AS count
                   FROM activities a
                  WHERE ((a.salesperson_id = rc.salesperson_id) AND ((a.created_at)::date >= rs.start_date) AND ((a.created_at)::date <= rs.end_date) AND (a.deleted_at IS NULL))) AS activities_raw,
            ( SELECT (count(*))::numeric AS count
                   FROM activities a
                  WHERE ((a.salesperson_id = rc.salesperson_id) AND ((a.created_at)::date >= rs.start_date) AND ((a.created_at)::date <= rs.end_date) AND (a.deleted_at IS NULL) AND (a.outcome = ANY (ARRAY['connected'::activity_outcome, 'qualified'::activity_outcome, 'scheduled'::activity_outcome, 'callback'::activity_outcome])))) AS conversations_raw
           FROM (((race_seasons rs
             CROSS JOIN race_cars rc)
             JOIN salespeople sp ON ((sp.id = rc.salesperson_id)))
             LEFT JOIN private.sales_visiveis s ON (((s.salesperson_id = rc.salesperson_id) AND ((s.created_at)::date >= rs.start_date) AND ((s.created_at)::date <= rs.end_date))))
          WHERE ((rs.status = 'active'::text) AND (((sp.role)::text = rs.role_type) OR ((sp.role)::text = 'hybrid'::text)))
          GROUP BY rs.id, rs.role_type, rs.start_date, rs.end_date, rs.goal_amount, rc.id, rc.salesperson_id, sp.name, sp.avatar_url, rc.car_number, rc.primary_color, rc.secondary_color, rc.car_style, rc.nickname
        ), scored AS (
         SELECT sm.season_id,
            sm.role_type,
            sm.start_date,
            sm.end_date,
            sm.goal_amount,
            sm.car_id,
            sm.salesperson_id,
            sm.salesperson_name,
            sm.avatar_url,
            sm.car_number,
            sm.primary_color,
            sm.secondary_color,
            sm.car_style,
            sm.nickname,
            sm.sales_value_raw,
            sm.deals_count_raw,
            sm.new_clients_raw,
            sm.activities_raw,
            sm.conversations_raw,
            COALESCE(( SELECT sum(((
                        CASE rsr.metric_code
                            WHEN 'sales_value'::text THEN sm.sales_value_raw
                            WHEN 'sales_value_originated'::text THEN sm.sales_value_raw
                            WHEN 'new_clients_activated'::text THEN sm.new_clients_raw
                            WHEN 'stakeholders_captured'::text THEN sm.new_clients_raw
                            WHEN 'routine_compliance'::text THEN sm.activities_raw
                            WHEN 'conversations_initiated'::text THEN sm.conversations_raw
                            WHEN 'markup_pct'::text THEN (sm.sales_value_raw * 0.3)
                            ELSE (0)::numeric
                        END * rsr.points_per_unit) * rsr.weight)) AS sum
                   FROM race_scoring_rules rsr
                  WHERE (rsr.season_id = sm.season_id)), sm.sales_value_raw) AS score_raw
           FROM season_metrics sm
        )
 SELECT season_id,
    car_id,
    salesperson_id,
    salesperson_name,
    avatar_url,
    car_number,
    primary_color,
    secondary_color,
    car_style,
    nickname,
    role_type,
    sales_value_raw AS total_sales,
    (deals_count_raw)::bigint AS deals_count,
    new_clients_raw AS new_clients_count,
    activities_raw AS activities_count,
    conversations_raw AS conversations_count,
    score_raw AS score,
        CASE
            WHEN (goal_amount > (0)::numeric) THEN LEAST(1.0, (score_raw / goal_amount))
            ELSE (0)::numeric
        END AS progress
   FROM scored;

-- ------------------------------------------------------------------ 4. so dado real, sempre
<<<<<<< HEAD
CREATE OR REPLACE FUNCTION private.trg_badges_venda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_desde timestamptz;
  v_mes timestamp;
  v_total bigint;
BEGIN
  v_desde := private.badges_desde();
  IF v_desde IS NULL OR NEW.closed_at IS NULL OR NEW.closed_at < v_desde THEN
    RETURN NEW;
  END IF;

  -- Primeira venda de verdade: quem ja tinha venda ganha antes do marco nao leva.
  IF NOT EXISTS (
    SELECT 1 FROM private.sales_reais s
     WHERE s.salesperson_id = NEW.salesperson_id
       AND s.id <> NEW.id
       AND s.deleted_at IS NULL
       AND s.status IN ('completed', 'won', 'closed')
       AND (s.closed_at IS NULL OR s.closed_at < v_desde)
  ) THEN
    PERFORM private.conceder_badges(NEW.salesperson_id, 'first_sale', 1);
  END IF;

  v_mes := date_trunc('month', NEW.closed_at AT TIME ZONE 'America/Sao_Paulo');
  SELECT count(*) INTO v_total
    FROM private.sales_reais s
   WHERE s.salesperson_id = NEW.salesperson_id
     AND s.deleted_at IS NULL
     AND s.status IN ('completed', 'won', 'closed')
     AND s.closed_at >= GREATEST(v_mes AT TIME ZONE 'America/Sao_Paulo', v_desde)
     AND s.closed_at < (v_mes + interval '1 month') AT TIME ZONE 'America/Sao_Paulo';
  PERFORM private.conceder_badges(NEW.salesperson_id, 'monthly_sales', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badges de venda falharam para %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION private.handle_performance_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_bet RECORD;
    v_xp_change INTEGER;
BEGIN
    -- Only process active bets for the salesperson involved
    FOR v_bet IN 
        SELECT * FROM public.performance_bets 
        WHERE status = 'active' 
        AND salesperson_id = NEW.salesperson_id
    LOOP
        -- Calculate current progress for this specific bet
        IF v_bet.bet_type = 'deals' THEN
            SELECT COUNT(*) INTO v_bet.current_value 
            FROM private.sales_reais 
            WHERE salesperson_id = v_bet.salesperson_id 
              AND created_at >= v_bet.created_at 
              AND created_at <= v_bet.ends_at
              AND (status = 'won' OR status = 'completed');
              
        ELSIF v_bet.bet_type = 'revenue' THEN
            SELECT COALESCE(SUM(amount), 0) INTO v_bet.current_value 
            FROM private.sales_reais 
            WHERE salesperson_id = v_bet.salesperson_id 
              AND created_at >= v_bet.created_at 
              AND created_at <= v_bet.ends_at
              AND (status = 'won' OR status = 'completed');
              
        ELSIF v_bet.bet_type = 'calls' THEN
            SELECT COUNT(*) INTO v_bet.current_value 
            FROM public.activities 
            WHERE salesperson_id = v_bet.salesperson_id 
              AND created_at >= v_bet.created_at 
              AND created_at <= v_bet.ends_at
              AND activity_type = 'call'
              AND deleted_at IS NULL;
              
        ELSIF v_bet.bet_type = 'meetings' THEN
            SELECT COUNT(*) INTO v_bet.current_value 
            FROM public.activities 
            WHERE salesperson_id = v_bet.salesperson_id 
              AND created_at >= v_bet.created_at 
              AND created_at <= v_bet.ends_at
              AND activity_type = 'meeting'
              AND deleted_at IS NULL;
              
        ELSIF v_bet.bet_type = 'activities' THEN
            SELECT COUNT(*) INTO v_bet.current_value 
            FROM public.activities 
            WHERE salesperson_id = v_bet.salesperson_id 
              AND created_at >= v_bet.created_at 
              AND created_at <= v_bet.ends_at
              AND deleted_at IS NULL;
        END IF;

        -- Update the current value and check status
        IF v_bet.current_value >= v_bet.target_value THEN
            -- Bet Won
            v_xp_change := (v_bet.xp_wagered * v_bet.xp_multiplier)::INTEGER;
            
            UPDATE public.performance_bets 
            SET current_value = v_bet.current_value,
                status = 'won', 
                resolved_at = now(),
                updated_at = now()
            WHERE id = v_bet.id;
            
            -- Award XP (xp_history → trigger sync_total_xp atualiza salesperson_xp)
            INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
            VALUES (v_bet.salesperson_id, v_xp_change, 'bet_won', v_bet.id::text, 'Vitória em Aposta: ' || COALESCE(v_bet.description, ''));
        ELSE
            UPDATE public.performance_bets 
            SET current_value = v_bet.current_value,
                updated_at = now()
            WHERE id = v_bet.id;
        END IF;
    END LOOP;
    
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_performance_bets()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_salesperson_id UUID;
BEGIN
    v_salesperson_id := COALESCE(NEW.salesperson_id, OLD.salesperson_id);

    -- Update active bets for this salesperson
    UPDATE public.performance_bets b
    SET current_value = (
        CASE 
            WHEN b.bet_type = 'deals' THEN (
                SELECT COUNT(*) FROM private.sales_reais 
                WHERE salesperson_id = v_salesperson_id AND deal_status = 'completed' AND created_at >= b.starts_at AND created_at <= b.ends_at
            )
            WHEN b.bet_type = 'revenue' THEN (
                SELECT COALESCE(SUM(amount), 0) FROM private.sales_reais 
                WHERE salesperson_id = v_salesperson_id AND deal_status = 'completed' AND created_at >= b.starts_at AND created_at <= b.ends_at
            )
            WHEN b.bet_type = 'calls' THEN (
                SELECT COUNT(*) FROM public.activities 
                WHERE salesperson_id = v_salesperson_id AND activity_type = 'call' AND created_at >= b.starts_at AND created_at <= b.ends_at AND deleted_at IS NULL
            )
            WHEN b.bet_type = 'meetings' THEN (
                SELECT COUNT(*) FROM public.activities 
                WHERE salesperson_id = v_salesperson_id AND activity_type = 'meeting' AND created_at >= b.starts_at AND created_at <= b.ends_at AND deleted_at IS NULL
            )
            WHEN b.bet_type = 'activities' THEN (
                SELECT COUNT(*) FROM public.activities 
                WHERE salesperson_id = v_salesperson_id AND created_at >= b.starts_at AND created_at <= b.ends_at AND deleted_at IS NULL
            )
            ELSE b.current_value
        END
    )
    WHERE b.status = 'active' AND b.salesperson_id = v_salesperson_id;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_battle_score()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ DECLARE v_battle_id UUID; v_metric TEXT; v_score NUMERIC; BEGIN FOR v_battle_id, v_metric IN SELECT b.id, b.metric FROM public.sales_battles b JOIN public.battle_participants p ON p.battle_id = b.id WHERE b.status = 'active' AND p.salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id) AND (b.starts_at <= NOW() AND b.ends_at >= NOW()) LOOP v_score := 0; IF v_metric = 'revenue' THEN SELECT COALESCE(SUM(amount), 0) INTO v_score FROM private.sales_reais WHERE salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id) AND (status = 'won' OR status = 'completed') AND created_at >= (SELECT starts_at FROM public.sales_battles WHERE id = v_battle_id); ELSIF v_metric = 'deals' THEN SELECT COUNT(*) INTO v_score FROM private.sales_reais WHERE salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id) AND (status = 'won' OR status = 'completed') AND created_at >= (SELECT starts_at FROM public.sales_battles WHERE id = v_battle_id); ELSIF v_metric = 'calls' THEN SELECT COUNT(*) INTO v_score FROM public.activities WHERE salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id) AND activity_type = 'call' AND deleted_at IS NULL AND created_at >= (SELECT starts_at FROM public.sales_battles WHERE id = v_battle_id); ELSIF v_metric = 'meetings' THEN SELECT COUNT(*) INTO v_score FROM public.activities WHERE salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id) AND activity_type = 'meeting' AND deleted_at IS NULL AND created_at >= (SELECT starts_at FROM public.sales_battles WHERE id = v_battle_id); END IF; UPDATE public.battle_participants SET current_score = v_score WHERE battle_id = v_battle_id AND salesperson_id = COALESCE(NEW.salesperson_id, OLD.salesperson_id); END LOOP; RETURN NEW; END; $function$;

CREATE OR REPLACE FUNCTION public.notify_sale_completion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_seller_name TEXT;
    v_sale_amount NUMERIC;
    v_seller_rank INT;
    v_recipient RECORD;
    v_recipient_rank INT;
    v_seller_id UUID;
    v_formatted_amount TEXT;
BEGIN
    -- Detect closure event (deal_status = 'completed' cobre o trio WON via
    -- coluna GENERATED — 'won'/'closed' também disparam o alerta).
    -- Dispara também quando uma venda já WON ganha dono depois
    -- (OLD.salesperson_id NULL → NEW preenchido) e ignora WON sem dono —
    -- competitive_chat_messages.salesperson_id é NOT NULL, inserir com
    -- NULL abortava a transação inteira.
    IF NEW.deal_status = 'completed'::deal_status
       AND NEW.salesperson_id IS NOT NULL
       AND (
         TG_OP = 'INSERT'
         OR OLD.deal_status IS DISTINCT FROM 'completed'::deal_status
         OR OLD.salesperson_id IS NULL
       ) THEN

        v_seller_id := NEW.salesperson_id;
        v_sale_amount := NEW.amount;
        v_formatted_amount := 'R$ ' || to_char(v_sale_amount, 'FM999G999G990D00');

        -- Get seller details
        SELECT name INTO v_seller_name FROM public.salespeople WHERE id = v_seller_id;

        -- Calculate seller rank at this exact moment
        SELECT pos INTO v_seller_rank
        FROM (
            SELECT salesperson_id, RANK() OVER (ORDER BY SUM(amount) DESC) as pos
            FROM private.sales_reais
            WHERE deal_status = 'completed'::deal_status
              AND created_at >= date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'
            GROUP BY salesperson_id
        ) snap WHERE salesperson_id = v_seller_id;

        IF v_seller_rank IS NULL THEN v_seller_rank := 1; END IF;

        -- Notify ALL other active salespeople
        FOR v_recipient IN
            SELECT sp.id, sp.auth_user_id, sp.name, COALESCE(r.pos, 0) as recipient_rank
            FROM public.salespeople sp
            LEFT JOIN (
                SELECT salesperson_id, RANK() OVER (ORDER BY SUM(amount) DESC) as pos
                FROM private.sales_reais
                WHERE deal_status = 'completed'::deal_status
                  AND created_at >= date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'
                GROUP BY salesperson_id
            ) r ON r.salesperson_id = sp.id
            WHERE sp.is_active = true
              AND sp.id != v_seller_id
              AND sp.auth_user_id IS NOT NULL
        LOOP
            v_recipient_rank := v_recipient.recipient_rank;

            -- 1. Insert individual notification
            INSERT INTO public.notifications (
                user_id,
                type,
                category,
                priority,
                title,
                message,
                icon,
                metadata
            ) VALUES (
                v_recipient.auth_user_id,
                'sale_alert',
                'gamification',
                'high',
                '🚀 ' || v_seller_name || ' vendeu!',
                'Fechou ' || v_formatted_amount || '! Rank dele: #' || v_seller_rank ||
                '. Seu rank: ' || CASE WHEN v_recipient_rank = 0 THEN 'S/R' ELSE '#' || v_recipient_rank END ||
                '. Vamos buscar!',
                'Zap',
                jsonb_build_object(
                    'sale_id', NEW.id,
                    'seller_id', v_seller_id,
                    'seller_name', v_seller_name,
                    'amount', v_sale_amount,
                    'seller_rank', v_seller_rank,
                    'recipient_rank', v_recipient_rank,
                    'is_competition_alert', true
                )
            );

            -- 2. Log audit history
            INSERT INTO public.sale_notifications_audit (
                sale_id,
                seller_id,
                seller_name,
                sale_amount,
                seller_rank_at_time,
                recipient_id,
                recipient_rank_at_time,
                notification_type
            ) VALUES (
                NEW.id,
                v_seller_id,
                v_seller_name,
                v_sale_amount,
                v_seller_rank,
                v_recipient.id,
                v_recipient_rank,
                'in-app'
            );
        END LOOP;

        -- Competitive Chat Post
        INSERT INTO public.competitive_chat_messages (
            salesperson_id,
            message,
            message_type
        ) VALUES (
            v_seller_id,
            'Acabei de fechar ' || v_formatted_amount || '! A meta tá logo ali! 🔥',
            'chat'
        );

    END IF;
    RETURN NEW;
END;
$function$;

=======
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
CREATE OR REPLACE FUNCTION private.conceder_badges_ranking_mensal(p_mes date DEFAULT NULL::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_mes timestamp;
  v_inicio timestamptz;
  v_fim timestamptz;
  v_total integer := 0;
  r record;
BEGIN
  v_mes := COALESCE(
    date_trunc('month', p_mes::timestamp),
    date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') - interval '1 month'
  );
  v_inicio := v_mes AT TIME ZONE 'America/Sao_Paulo';
  v_fim := (v_mes + interval '1 month') AT TIME ZONE 'America/Sao_Paulo';

  IF private.badges_desde() IS NULL OR v_inicio < private.badges_desde() OR v_fim > now() THEN
    RETURN 0;
  END IF;

  FOR r IN
    SELECT s.salesperson_id,
           rank() OVER (ORDER BY sum(s.amount) DESC, count(*) DESC) AS posicao
      FROM private.sales_reais s
      JOIN public.salespeople p ON p.id = s.salesperson_id AND p.is_active
     WHERE s.status IN ('completed', 'won', 'closed')
       AND s.deleted_at IS NULL
       AND COALESCE(s.closed_at, s.updated_at) >= v_inicio
       AND COALESCE(s.closed_at, s.updated_at) < v_fim
     GROUP BY s.salesperson_id
  LOOP
    IF r.posicao = 1 THEN
      v_total := v_total + private.conceder_badges(r.salesperson_id, 'monthly_rank_1', 1);
    END IF;
    IF r.posicao <= 3 THEN
      v_total := v_total + private.conceder_badges(r.salesperson_id, 'monthly_top_3', 1);
    END IF;
  END LOOP;

  RETURN v_total;
END;
$function$;

CREATE OR REPLACE FUNCTION public.compute_challenge_progress_value(p_salesperson_id uuid, p_challenge_type text, p_start date, p_end date)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_types activity_type[];
  v_val integer;
BEGIN
  IF p_challenge_type = 'sales' THEN
    -- WON canônico: ('completed','won','closed')
    SELECT count(*) INTO v_val
      FROM private.sales_reais s
     WHERE s.salesperson_id = p_salesperson_id
       AND s.status = ANY (ARRAY['completed','won','closed'])
       AND s.created_at::date BETWEEN p_start AND p_end;
  ELSIF p_challenge_type = 'proposals' THEN
    SELECT count(*) INTO v_val
      FROM private.quotes_reais q
     WHERE q.created_by = p_salesperson_id
       AND q.created_at::date BETWEEN p_start AND p_end;
  ELSIF p_challenge_type = 'follow_up' THEN
    SELECT count(*) INTO v_val
      FROM public.follow_up_audit_logs f
     WHERE f.user_id = (
             SELECT sp.auth_user_id FROM public.salespeople sp
              WHERE sp.id = p_salesperson_id
           )
       AND f.created_at::date BETWEEN p_start AND p_end;
  ELSE
    v_types := CASE p_challenge_type
      WHEN 'calls' THEN ARRAY['call'::activity_type]
      WHEN 'emails' THEN ARRAY['email'::activity_type]
      WHEN 'meetings' THEN ARRAY['meeting'::activity_type]
      WHEN 'demos' THEN ARRAY['meeting'::activity_type]
      WHEN 'linkedin' THEN ARRAY['linkedin'::activity_type]
      WHEN 'whatsapp' THEN ARRAY['whatsapp'::activity_type]
      ELSE NULL -- 'any'/'activity'/desconhecidos: qualquer tipo
    END;
    SELECT count(*) INTO v_val
      FROM public.activities a
     WHERE a.salesperson_id = p_salesperson_id
       AND a.created_at::date BETWEEN p_start AND p_end
       AND (v_types IS NULL OR a.activity_type = ANY (v_types));
  END IF;
  RETURN COALESCE(v_val, 0);
END;
$function$;

CREATE OR REPLACE FUNCTION public.compute_pipeline_inspection()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _r RECORD;
  _flags jsonb;
  _last_act timestamptz;
  _days_act integer;
  _days_stage integer;
  _count integer := 0;
BEGIN
  IF NOT is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  FOR _r IN
    SELECT id, status, updated_at, salesperson_id
    FROM private.sales_reais
    WHERE status NOT IN ('completed','won','closed','lost','cancelled')
  LOOP
    _flags := '[]'::jsonb;
    _days_stage := EXTRACT(epoch FROM (now() - _r.updated_at))::integer / 86400;

    SELECT MAX(created_at) INTO _last_act FROM public.activities WHERE sale_id = _r.id AND deleted_at IS NULL;
    _days_act := CASE WHEN _last_act IS NULL THEN NULL ELSE EXTRACT(epoch FROM (now() - _last_act))::integer / 86400 END;

    IF _days_stage > 14 THEN _flags := _flags || jsonb_build_array(jsonb_build_object('flag','stale_stage','severity','high','days',_days_stage)); END IF;
    IF _days_act IS NULL OR _days_act > 7 THEN _flags := _flags || jsonb_build_array(jsonb_build_object('flag','no_recent_activity','severity','medium','days',_days_act)); END IF;
    IF NOT EXISTS (SELECT 1 FROM public.buying_committee_members WHERE sale_id = _r.id AND committee_role IN ('decision_maker','champion')) THEN
      _flags := _flags || jsonb_build_array(jsonb_build_object('flag','no_decision_maker','severity','high'));
    END IF;
    IF (SELECT COUNT(*) FROM public.buying_committee_members WHERE sale_id = _r.id) <= 1 THEN
      _flags := _flags || jsonb_build_array(jsonb_build_object('flag','single_threaded','severity','medium'));
    END IF;

    INSERT INTO public.pipeline_inspection_snapshots
      (sale_id, stage, days_in_stage, last_activity_at, days_since_activity, risk_flags)
    VALUES (_r.id, _r.status, _days_stage, _last_act, _days_act, _flags);
    _count := _count + 1;
  END LOOP;

  RETURN _count;
END;
$function$;

CREATE OR REPLACE FUNCTION private.update_performance_bet_progress()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    bet_record RECORD;
    progress_val NUMERIC;
    xp_change INTEGER;
BEGIN
    FOR bet_record IN 
        SELECT * FROM public.performance_bets 
        WHERE status = 'active'
    LOOP
        progress_val := 0;
        
        -- Calculate progress based on bet type
        IF bet_record.bet_type = 'deals' THEN
            SELECT COUNT(*) INTO progress_val 
            FROM private.sales_reais 
            WHERE salesperson_id = bet_record.salesperson_id 
              AND created_at >= bet_record.created_at 
              AND created_at <= bet_record.ends_at
              AND (status = 'won' OR status = 'completed');
              
        ELSIF bet_record.bet_type = 'revenue' THEN
            SELECT COALESCE(SUM(amount), 0) INTO progress_val 
            FROM private.sales_reais 
            WHERE salesperson_id = bet_record.salesperson_id 
              AND created_at >= bet_record.created_at 
              AND created_at <= bet_record.ends_at
              AND (status = 'won' OR status = 'completed');
              
        ELSIF bet_record.bet_type = 'calls' THEN
            SELECT COUNT(*) INTO progress_val 
            FROM public.activities 
            WHERE salesperson_id = bet_record.salesperson_id 
              AND created_at >= bet_record.created_at 
              AND created_at <= bet_record.ends_at
              AND activity_type = 'call'
              AND deleted_at IS NULL;
              
        ELSIF bet_record.bet_type = 'meetings' THEN
            SELECT COUNT(*) INTO progress_val 
            FROM public.activities 
            WHERE salesperson_id = bet_record.salesperson_id 
              AND created_at >= bet_record.created_at 
              AND created_at <= bet_record.ends_at
              AND activity_type = 'meeting'
              AND deleted_at IS NULL;
              
        ELSIF bet_record.bet_type = 'activities' THEN
            SELECT COUNT(*) INTO progress_val 
            FROM public.activities 
            WHERE salesperson_id = bet_record.salesperson_id 
              AND created_at >= bet_record.created_at 
              AND created_at <= bet_record.ends_at
              AND deleted_at IS NULL;
        END IF;

        -- Update the current value
        UPDATE public.performance_bets 
        SET current_value = progress_val,
            updated_at = now()
        WHERE id = bet_record.id;
        
        -- Check if target reached (WON)
        IF progress_val >= bet_record.target_value THEN
            UPDATE public.performance_bets 
            SET status = 'won', resolved_at = now() 
            WHERE id = bet_record.id;
            
            xp_change := (bet_record.xp_wagered * bet_record.xp_multiplier)::INTEGER;
            
            -- Award XP (xp_history → trigger sync_total_xp atualiza salesperson_xp; não somar aqui de novo)
            INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
            VALUES (bet_record.salesperson_id, xp_change, 'bet_won', bet_record.id, 'Ganhou aposta: ' || bet_record.description);
            
        -- Check if expired (LOST)
        ELSIF now() > bet_record.ends_at THEN
            UPDATE public.performance_bets 
            SET status = 'lost', resolved_at = now() 
            WHERE id = bet_record.id;
            
            UPDATE public.salesperson_xp 
            SET total_xp = GREATEST(0, total_xp - bet_record.xp_wagered),
                updated_at = now()
            WHERE salesperson_id = bet_record.salesperson_id;
        END IF;
    END LOOP;
END;
$function$;

CREATE OR REPLACE FUNCTION private.follow_up_rotina_diaria(p_agora timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_cfg public.follow_up_settings%ROWTYPE;
  v_abertos constant text[] :=
    ARRAY['lead','prospecting','qualified','proposal','negotiation','pending','open'];
  v_tarefas integer := 0;
  v_alertas integer := 0;
BEGIN
  -- Duas execuções simultâneas criariam tarefa em dobro.
  PERFORM pg_advisory_xact_lock(hashtext('private.follow_up_rotina_diaria'));

  SELECT * INTO v_cfg
    FROM public.follow_up_settings
   ORDER BY updated_at DESC NULLS LAST
   LIMIT 1;

  IF v_cfg.auto_reactivate_class_a IS TRUE AND v_cfg.auto_reactivate_since IS NOT NULL THEN
    WITH automatica AS (
      SELECT t.id, t.sale_id, t.created_at
        FROM public.tasks t
       WHERE t.status = 'pending'
         AND t.deleted_at IS NULL
         AND t.task_type = 'follow_up'
         AND t.description LIKE 'Deal estagnado há %'
    ), alvo AS (
      SELECT s.id, s.client_name, s.product_name, s.salesperson_id,
             floor(extract(epoch FROM p_agora - s.updated_at) / 86400)::int AS dias,
             (SELECT a.id FROM automatica a
               WHERE a.sale_id = s.id
               ORDER BY a.created_at DESC
               LIMIT 1) AS tarefa_parado
        FROM private.sales_reais s
        JOIN public.lead_scores ls ON ls.sale_id = s.id AND ls.score >= 80
        JOIN public.salespeople sp ON sp.id = s.salesperson_id AND sp.is_active
       CROSS JOIN LATERAL (SELECT s.updated_at + interval '360 hours' AS em) congelou
       WHERE s.status = ANY (v_abertos)
         AND s.deleted_at IS NULL
         AND congelou.em <= p_agora
         AND congelou.em >= v_cfg.auto_reactivate_since
         AND NOT EXISTS (
               SELECT 1 FROM public.tasks t
                WHERE t.sale_id = s.id
                  AND ((t.deleted_at IS NULL AND t.status IN ('pending', 'in_progress'))
                       OR coalesce(t.completed_at, t.created_at) >= congelou.em)
                  AND NOT EXISTS (SELECT 1 FROM automatica a WHERE a.id = t.id))
         AND NOT EXISTS (
               SELECT 1 FROM public.follow_up_audit_logs l
                WHERE l.sale_id = s.id
                  AND l.action_type = 'auto_reactivation_task'
                  AND l.created_at >= s.updated_at)
    ), promovidas AS (
      UPDATE public.tasks t
         SET priority = 'high',
             title = 'Reativação Classe A: ' || a.client_name,
             description = 'Lead Classe A congelado há ' || a.dias
               || ' dias sem movimento. ' || t.description
        FROM alvo a
       WHERE t.id = a.tarefa_parado
      RETURNING t.id, t.sale_id
    ), criadas AS (
      INSERT INTO public.tasks
        (title, description, salesperson_id, sale_id, priority, task_type, due_date)
      SELECT 'Reativação Classe A: ' || a.client_name,
             'Lead Classe A congelado há ' || a.dias || ' dias sem movimento. Produto: '
               || a.product_name || '.',
             a.salesperson_id, a.id, 'high', 'follow_up',
             (p_agora AT TIME ZONE 'America/Sao_Paulo')::date
        FROM alvo a
       WHERE a.tarefa_parado IS NULL
      RETURNING id, sale_id
    )
    INSERT INTO public.follow_up_audit_logs (sale_id, action_type, details, status, created_at)
    SELECT r.sale_id, 'auto_reactivation_task',
           jsonb_build_object('task_id', r.id, 'promovida', r.promovida),
           'success', p_agora
      FROM (SELECT id, sale_id, true AS promovida FROM promovidas
             UNION ALL
            SELECT id, sale_id, false FROM criadas) r;
    GET DIAGNOSTICS v_tarefas = ROW_COUNT;
  END IF;

  IF v_cfg.cadence_alerts_enabled IS TRUE AND v_cfg.cadence_alerts_since IS NOT NULL THEN
    WITH marcos AS (
      SELECT DISTINCT d AS dia
        FROM unnest(v_cfg.cadence_days) AS d
       WHERE d > 0
    ), cruzou AS (
      -- Um marco por venda (o maior). A janela de 48h cobre uma execução perdida
      -- sem despejar o atraso acumulado.
      SELECT DISTINCT ON (s.id)
             s.id AS sale_id, s.client_name, sp.auth_user_id AS user_id, m.dia
        FROM private.sales_reais s
        JOIN public.salespeople sp
          ON sp.id = s.salesperson_id AND sp.is_active AND sp.auth_user_id IS NOT NULL
       CROSS JOIN marcos m
       CROSS JOIN LATERAL (SELECT s.updated_at + make_interval(hours => m.dia * 24) AS em) marco
       WHERE s.status = ANY (v_abertos)
         AND s.deleted_at IS NULL
         AND marco.em <= p_agora
         AND marco.em > p_agora - interval '48 hours'
         AND marco.em >= v_cfg.cadence_alerts_since
         AND NOT EXISTS (
               SELECT 1 FROM public.follow_up_audit_logs l
                WHERE l.sale_id = s.id
                  AND l.action_type = 'cadence_alert'
                  AND l.created_at >= s.updated_at
                  AND l.details -> 'dias' >= to_jsonb(m.dia))
       ORDER BY s.id, m.dia DESC
    ), numerado AS (
      SELECT c.*,
             row_number() OVER (PARTITION BY c.user_id ORDER BY c.dia DESC, c.client_name) AS n
        FROM cruzou c
    ), avisos AS (
      INSERT INTO public.notifications
        (user_id, type, category, priority, title, message, action_url, action_label, metadata)
      SELECT user_id, 'follow_up_cadence', 'sales', 'medium',
             CASE WHEN count(*) = 1 THEN '1 negócio sem movimento'
                  ELSE count(*) || ' negócios sem movimento' END,
             string_agg(client_name || ' (D+' || dia || ')', ', ' ORDER BY n)
               FILTER (WHERE n <= 5)
               || CASE WHEN count(*) > 5 THEN ' e mais ' || (count(*) - 5) ELSE '' END,
             '/follow-up', 'Ver follow-up',
             jsonb_build_object('sale_ids', jsonb_agg(sale_id ORDER BY n))
        FROM numerado
       GROUP BY user_id
    )
    INSERT INTO public.follow_up_audit_logs (sale_id, action_type, details, status, created_at)
    SELECT sale_id, 'cadence_alert', jsonb_build_object('dias', dia), 'success', p_agora
      FROM numerado;
    GET DIAGNOSTICS v_alertas = ROW_COUNT;
  END IF;

  RETURN jsonb_build_object('tarefas', v_tarefas, 'alertas', v_alertas);
END;
$function$;

CREATE OR REPLACE FUNCTION public.check_sla_violations()
 RETURNS TABLE(processed integer, new_warnings integer, new_violations integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _row RECORD;
  _hours NUMERIC;
  _new_status TEXT;
  _processed INT := 0;
  _warnings INT := 0;
  _violations INT := 0;
BEGIN
  FOR _row IN
    SELECT s.id AS sale_id,
           COALESCE(hh.stage, s.stage, s.status) AS stage,
           COALESCE(hh.entered_at, s.updated_at) AS entered_at,
           p.id AS policy_id,
           p.max_hours,
           p.warning_hours
    FROM private.sales_reais s
    LEFT JOIN LATERAL (
      SELECT h.stage, h.entered_at
      FROM public.deal_stage_history h
      WHERE h.sale_id = s.id
      ORDER BY h.entered_at DESC
      LIMIT 1
    ) hh ON true
    JOIN public.sla_policies p
      ON p.stage = COALESCE(hh.stage, s.stage, s.status)
     AND p.is_active = true
    WHERE s.status NOT IN ('completed', 'won', 'closed', 'lost', 'cancelled')
  LOOP
    _processed := _processed + 1;
    _hours := EXTRACT(EPOCH FROM (now() - _row.entered_at)) / 3600.0;

    IF _hours >= _row.max_hours THEN
      _new_status := 'violated';
    ELSIF _hours >= _row.warning_hours THEN
      _new_status := 'warning';
    ELSE
      CONTINUE;
    END IF;

    -- Violacao ja resolvida DEPOIS da entrada no estagio atual nao volta: e o
    -- que faz o botao "Resolver" da tela valer alguma coisa.
    IF EXISTS (
      SELECT 1
      FROM public.sla_violations v
      WHERE v.sale_id = _row.sale_id
        AND v.stage = _row.stage
        AND v.resolved_at IS NOT NULL
        AND v.resolved_at > _row.entered_at
    ) THEN
      CONTINUE;
    END IF;

    INSERT INTO public.sla_violations (sale_id, policy_id, stage, hours_in_stage, status)
    VALUES (_row.sale_id, _row.policy_id, _row.stage, _hours, _new_status)
    ON CONFLICT (sale_id, stage) WHERE resolved_at IS NULL
    DO UPDATE SET
      policy_id = EXCLUDED.policy_id,
      hours_in_stage = EXCLUDED.hours_in_stage,
      status = EXCLUDED.status;

    IF _new_status = 'warning' THEN _warnings := _warnings + 1;
    ELSE _violations := _violations + 1; END IF;
  END LOOP;

  RETURN QUERY SELECT _processed, _warnings, _violations;
END;
$function$;

CREATE OR REPLACE FUNCTION private.notify_rank_overtake()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_ganhas constant text[] := ARRAY['completed', 'won', 'closed'];
  v_mes constant timestamp := date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo');
  v_inicio constant timestamptz := v_mes AT TIME ZONE 'America/Sao_Paulo';
  v_fim constant timestamptz := (v_mes + interval '1 month') AT TIME ZONE 'America/Sao_Paulo';
  v_novas_ganhas uuid[];
BEGIN
  BEGIN
    IF TG_OP = 'INSERT' THEN
      SELECT array_agg(n.id) INTO v_novas_ganhas
        FROM linhas_novas n
       WHERE n.status = ANY (v_ganhas)
         AND n.salesperson_id IS NOT NULL
         AND n.deleted_at IS NULL;
    ELSE
      SELECT array_agg(n.id) INTO v_novas_ganhas
        FROM linhas_novas n
        JOIN linhas_antigas o ON o.id = n.id
       WHERE n.status = ANY (v_ganhas)
         AND n.salesperson_id IS NOT NULL
         AND n.deleted_at IS NULL
         AND NOT (o.status = ANY (v_ganhas)
                  AND o.salesperson_id IS NOT NULL
                  AND o.deleted_at IS NULL);
    END IF;

    IF v_novas_ganhas IS NULL THEN
      RETURN NULL;
    END IF;

    WITH placar AS (
      SELECT p.id,
             COALESCE(sum(s.amount), 0) AS total,
             count(s.id) AS negocios,
             COALESCE(sum(s.amount) FILTER (WHERE s.id <> ALL (v_novas_ganhas)), 0) AS total_antes,
             count(s.id) FILTER (WHERE s.id <> ALL (v_novas_ganhas)) AS negocios_antes
        FROM public.salespeople p
        LEFT JOIN private.sales_reais s
          ON s.salesperson_id = p.id
         AND s.status = ANY (v_ganhas)
         AND s.deleted_at IS NULL
         AND COALESCE(s.closed_at, s.updated_at) >= v_inicio
         AND COALESCE(s.closed_at, s.updated_at) < v_fim
       WHERE p.is_active AND NOT p.eh_teste
       GROUP BY p.id
    ),
    posicoes AS (
      SELECT placar.*,
             rank() OVER (ORDER BY total_antes DESC, negocios_antes DESC) AS posicao_antes,
             rank() OVER (ORDER BY total DESC, negocios DESC) AS posicao_depois
        FROM placar
    )
    INSERT INTO public.rank_change_notifications
      (salesperson_id, overtaken_by_id, old_rank, new_rank, context)
    SELECT a.id, b.id, a.posicao_antes, a.posicao_depois, 'monthly'
      FROM posicoes b
      JOIN posicoes a ON a.id <> b.id
     WHERE b.negocios > b.negocios_antes          -- b avancou nesta operacao
       AND a.posicao_antes < b.posicao_antes      -- a estava a frente
       AND b.posicao_depois < a.posicao_depois    -- b passou a frente
       AND a.posicao_depois > a.posicao_antes;    -- e a de fato caiu
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'alerta de ultrapassagem nao gravado: % (%)', SQLERRM, SQLSTATE;
  END;

  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION private.sincronizar_territorio(p_territory_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_top_salesperson_id UUID;
    v_top_revenue NUMERIC;
    v_top_deals INTEGER;
    v_current_owner_id UUID;
BEGIN
    IF p_territory_id IS NULL THEN
        RETURN;
    END IF;

    SELECT salesperson_id, revenue, deals
      INTO v_top_salesperson_id, v_top_revenue, v_top_deals
    FROM (
        SELECT s.salesperson_id,
               SUM(s.amount) AS revenue,
               COUNT(*)::INTEGER AS deals
          FROM private.sales_reais s
         WHERE s.territory_id = p_territory_id
           AND s.deal_status = 'completed'::public.deal_status
           AND s.salesperson_id IS NOT NULL
         GROUP BY s.salesperson_id
         ORDER BY revenue DESC
         LIMIT 1
    ) sub;

    SELECT current_owner_id INTO v_current_owner_id
      FROM public.territories
     WHERE id = p_territory_id;

    UPDATE public.territories
       SET total_revenue = COALESCE((
             SELECT SUM(s.amount) FROM private.sales_reais s
              WHERE s.territory_id = p_territory_id
                AND s.deal_status = 'completed'::public.deal_status), 0),
           total_deals = COALESCE((
             SELECT COUNT(*) FROM private.sales_reais s
              WHERE s.territory_id = p_territory_id
                AND s.deal_status = 'completed'::public.deal_status), 0),
           updated_at = now()
     WHERE id = p_territory_id;

<<<<<<< HEAD
    -- Sem venda de verdade, o territorio fica sem dono.
    IF v_top_salesperson_id IS NULL AND v_current_owner_id IS NOT NULL THEN
        UPDATE public.territories SET current_owner_id = NULL, conquered_at = NULL WHERE id = p_territory_id;
        UPDATE public.territory_history SET lost_at = now() WHERE territory_id = p_territory_id AND lost_at IS NULL;
    END IF;

=======
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
    IF v_top_salesperson_id IS NOT NULL
       AND v_top_salesperson_id IS DISTINCT FROM v_current_owner_id THEN
        UPDATE public.territories
           SET current_owner_id = v_top_salesperson_id,
               conquered_at = now()
         WHERE id = p_territory_id;

        INSERT INTO public.territory_history
          (territory_id, salesperson_id, revenue_contribution, deals_count, conquered_at)
        VALUES (p_territory_id, v_top_salesperson_id, COALESCE(v_top_revenue, 0),
                COALESCE(v_top_deals, 0), now());
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION private.update_territory_conquests()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    territory_rec RECORD;
    top_owner_id UUID;
    top_revenue NUMERIC;
    total_deals_val INTEGER;
    total_revenue_val NUMERIC;
    old_owner_id UUID;
    v_territory_id UUID;
BEGIN
    FOR territory_rec IN
        SELECT DISTINCT COALESCE(product_name, category, 'Outros') as t_name
          FROM private.sales_reais
         WHERE deal_status = 'completed'::public.deal_status
    LOOP
        SELECT salesperson_id, SUM(amount) INTO top_owner_id, top_revenue
        FROM private.sales_reais
        WHERE COALESCE(product_name, category, 'Outros') = territory_rec.t_name
          AND deal_status = 'completed'::public.deal_status
          AND salesperson_id IS NOT NULL
        GROUP BY salesperson_id
        ORDER BY 2 DESC
        LIMIT 1;

        SELECT SUM(amount), COUNT(*) INTO total_revenue_val, total_deals_val
        FROM private.sales_reais
        WHERE COALESCE(product_name, category, 'Outros') = territory_rec.t_name
          AND deal_status = 'completed'::public.deal_status;

        -- Dono anterior lido ANTES do upsert: é o que define conquista real.
        SELECT current_owner_id INTO old_owner_id
        FROM public.territories WHERE name = territory_rec.t_name;

        INSERT INTO public.territories (name, current_owner_id, total_revenue, total_deals, conquered_at)
        VALUES (territory_rec.t_name, top_owner_id, total_revenue_val, total_deals_val, now())
        ON CONFLICT (name) DO UPDATE
        SET current_owner_id = COALESCE(EXCLUDED.current_owner_id, territories.current_owner_id),
            total_revenue = EXCLUDED.total_revenue,
            total_deals = EXCLUDED.total_deals,
            conquered_at = CASE WHEN territories.current_owner_id IS NULL OR territories.current_owner_id <> EXCLUDED.current_owner_id THEN now() ELSE territories.conquered_at END,
            updated_at = now();

        IF top_owner_id IS NOT NULL
           AND (old_owner_id IS NULL OR old_owner_id <> top_owner_id) THEN
             SELECT id INTO v_territory_id
             FROM public.territories WHERE name = territory_rec.t_name;

             UPDATE public.territory_history
                SET lost_at = now()
              WHERE territory_id = v_territory_id
                AND lost_at IS NULL;

             INSERT INTO public.territory_history (territory_id, salesperson_id, revenue_contribution, deals_count, conquered_at)
             VALUES (v_territory_id, top_owner_id, top_revenue, total_deals_val, now());
        END IF;
    END LOOP;
END;
$function$;

<<<<<<< HEAD
-- Venda de teste nao avisa, nao entra no feed, nao move a corrida e nao da medalha.
DROP TRIGGER IF EXISTS tr_notify_sale_completion ON public.sales;
CREATE TRIGGER tr_notify_sale_completion AFTER INSERT OR UPDATE OF status, deal_status, salesperson_id ON public.sales FOR EACH ROW WHEN (NOT new.eh_teste) EXECUTE FUNCTION notify_sale_completion();
DROP TRIGGER IF EXISTS tr_notify_sale_victory ON public.sales;
CREATE TRIGGER tr_notify_sale_victory AFTER UPDATE ON public.sales FOR EACH ROW WHEN ((NOT new.eh_teste) AND (new.deal_status = 'completed'::deal_status)) EXECUTE FUNCTION fn_notify_victory();
DROP TRIGGER IF EXISTS tr_victory_sale ON public.sales;
CREATE TRIGGER tr_victory_sale AFTER UPDATE ON public.sales FOR EACH ROW WHEN ((NOT new.eh_teste) AND (old.deal_status IS DISTINCT FROM new.deal_status)) EXECUTE FUNCTION auto_victory_post();
DROP TRIGGER IF EXISTS trg_broadcast_sale_completed ON public.sales;
CREATE TRIGGER trg_broadcast_sale_completed AFTER INSERT OR UPDATE OF status, deal_status, salesperson_id ON public.sales FOR EACH ROW WHEN (NOT new.eh_teste) EXECUTE FUNCTION broadcast_sale_completed();
DROP TRIGGER IF EXISTS trg_process_race_event_on_sale ON public.sales;
CREATE TRIGGER trg_process_race_event_on_sale AFTER INSERT OR UPDATE OF status, salesperson_id ON public.sales FOR EACH ROW WHEN (NOT new.eh_teste) EXECUTE FUNCTION process_race_event_on_sale();
DROP TRIGGER IF EXISTS trg_badges_venda ON public.sales;
CREATE TRIGGER trg_badges_venda AFTER INSERT OR UPDATE OF status, salesperson_id ON public.sales FOR EACH ROW WHEN ((NOT new.eh_teste) AND ((new.salesperson_id IS NOT NULL) AND (new.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])))) EXECUTE FUNCTION private.trg_badges_venda();
-- Venda de teste nao e distribuida: com vendedor de verdade ela perderia a marca.
DROP TRIGGER IF EXISTS trg_auto_assign_lead_on_sale ON public.sales;
CREATE TRIGGER trg_auto_assign_lead_on_sale AFTER INSERT ON public.sales FOR EACH ROW WHEN ((NOT new.eh_teste) AND (new.salesperson_id IS NULL)) EXECUTE FUNCTION tg_auto_assign_lead_on_sale();

-- ------------------------------------------------------------------ 5. distribuicao
CREATE OR REPLACE FUNCTION public.auto_assign_lead(_sale_id uuid)
 RETURNS TABLE(assigned_to uuid, strategy text, rule_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rule public.lead_routing_rules%ROWTYPE;
  v_sale public.sales%ROWTYPE;
  v_existing public.lead_assignments%ROWTYPE;
  v_chosen uuid;
BEGIN
  -- `pg_trigger_depth() > 0` = a chamada vem do trigger
  -- `trg_auto_assign_lead_on_sale`, não de uma requisição de usuário. Sem esta
  -- saída, criar venda como vendedor comum dispararia o trigger, o trigger
  -- chamaria esta função com auth.uid() de quem não é gestor e o 42501
  -- abortaria o INSERT da venda — o roteamento quebraria a criação de venda.
  IF pg_trigger_depth() = 0
    AND auth.role() <> 'service_role'
    AND (auth.uid() IS NULL OR NOT public.is_admin_or_manager(auth.uid())) THEN
    RAISE EXCEPTION 'Apenas administradores e gestores podem atribuir leads'
      USING ERRCODE = '42501';
  END IF;

  IF _sale_id IS NULL THEN
    RAISE EXCEPTION 'sale_id é obrigatório' USING ERRCODE = '22023';
  END IF;

  -- Evita que duas atribuições simultâneas escolham o mesmo vendedor a partir
  -- da mesma carga. O lock da venda garante idempotência da chamada repetida.
  PERFORM pg_advisory_xact_lock(hashtextextended('auto_assign_lead', 0));

  SELECT *
  INTO v_sale
  FROM public.sales
  WHERE id = _sale_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada' USING ERRCODE = 'P0002';
  END IF;

  IF v_sale.eh_teste THEN
    RAISE EXCEPTION 'Venda de teste não é distribuída' USING ERRCODE = 'P0001';
  END IF;

  IF v_sale.salesperson_id IS NOT NULL THEN
    SELECT *
    INTO v_existing
    FROM public.lead_assignments
    WHERE sale_id = _sale_id
    ORDER BY assigned_at DESC, id DESC
    LIMIT 1;

    RETURN QUERY
      SELECT v_sale.salesperson_id,
             COALESCE(v_existing.strategy_used, 'already_assigned'),
             v_existing.rule_id;
    RETURN;
  END IF;

  SELECT r.*
  INTO v_rule
  FROM public.lead_routing_rules AS r
  WHERE r.is_active IS TRUE
    AND (r.filter_min_value IS NULL OR v_sale.amount >= r.filter_min_value)
    AND (r.filter_source IS NULL OR r.filter_source = v_sale.source)
    -- Cargo do contato (filter_job_titles): a regra casa se ALGUM contato da
    -- venda tiver um dos cargos listados. Comparação sem caixa e sem espaço
    -- nas pontas, porque cargo é texto digitado.
    AND (
      r.filter_job_titles IS NULL
      OR cardinality(r.filter_job_titles) = 0
      OR EXISTS (
        SELECT 1
        FROM public.account_contacts AS ac
        WHERE ac.sale_id = v_sale.id
          AND ac.job_title IS NOT NULL
          AND lower(btrim(ac.job_title)) IN (
            SELECT lower(btrim(t)) FROM unnest(r.filter_job_titles) AS t
          )
      )
    )
    -- Papel de compra do contato (filter_role → account_contacts.buying_role).
    AND (
      r.filter_role IS NULL
      OR btrim(r.filter_role) = ''
      OR EXISTS (
        SELECT 1
        FROM public.account_contacts AS ac
        WHERE ac.sale_id = v_sale.id
          AND ac.buying_role IS NOT NULL
          AND lower(btrim(ac.buying_role)) = lower(btrim(r.filter_role))
      )
    )
    -- filter_state (UF) NÃO É AVALIÁVEL: não existe UF em nenhuma tabela do
    -- banco (varredura nas 450 tabelas do types.ts gerado: nem clients, nem
    -- accounts, nem sales guardam estado/UF; accounts só tem country). Antes
    -- desta migration o predicado simplesmente não existia, então uma regra
    -- com UF preenchida casava como se não tivesse filtro nenhum e mandava
    -- lead de qualquer estado para o vendedor daquela UF, em silêncio. Agora
    -- a regra com UF não casa, e o erro abaixo diz o motivo. Para a UF voltar
    -- a valer é preciso primeiro passar a guardar UF do cliente.
    AND COALESCE(btrim(r.filter_state), '') = ''
  ORDER BY r.priority ASC, r.created_at ASC, r.id ASC
  LIMIT 1;

  IF NOT FOUND THEN
    IF EXISTS (
      SELECT 1 FROM public.lead_routing_rules
      WHERE is_active IS TRUE
        AND COALESCE(btrim(filter_state), '') <> ''
    ) THEN
      RAISE EXCEPTION 'Nenhuma regra ativa é compatível: existe regra com filtro de UF, que o sistema não avalia porque não há UF cadastrada no cliente'
        USING ERRCODE = 'P0001';
    END IF;
    RAISE EXCEPTION 'Nenhuma regra ativa é compatível com a venda'
      USING ERRCODE = 'P0001';
  END IF;

  IF v_rule.strategy = 'round_robin' THEN
    SELECT s.id
    INTO v_chosen
    FROM public.salespeople AS s
    LEFT JOIN public.lead_assignments AS la ON la.salesperson_id = s.id
    WHERE s.is_active IS TRUE AND NOT s.eh_teste
    GROUP BY s.id
    ORDER BY MAX(la.assigned_at) NULLS FIRST, s.id
    LIMIT 1;
  ELSIF v_rule.strategy = 'least_loaded' THEN
    SELECT s.id
    INTO v_chosen
    FROM public.salespeople AS s
    LEFT JOIN private.sales_reais AS sa
      ON sa.salesperson_id = s.id
      AND sa.status NOT IN ('completed', 'won', 'closed', 'lost', 'cancelled')
    WHERE s.is_active IS TRUE AND NOT s.eh_teste
    GROUP BY s.id
    ORDER BY COUNT(sa.id) ASC, s.id
    LIMIT 1;
  ELSIF v_rule.strategy = 'top_performer' THEN
    SELECT s.id
    INTO v_chosen
    FROM public.salespeople AS s
    LEFT JOIN private.sales_reais AS sa
      ON sa.salesperson_id = s.id
      AND sa.status IN ('completed', 'won', 'closed')
    WHERE s.is_active IS TRUE AND NOT s.eh_teste
    GROUP BY s.id
    ORDER BY COALESCE(SUM(sa.amount), 0) DESC, s.id
    LIMIT 1;
  ELSE
    RAISE EXCEPTION 'Estratégia de regra não suportada: %', v_rule.strategy
      USING ERRCODE = '22023';
  END IF;

  IF v_chosen IS NULL THEN
    RAISE EXCEPTION 'Nenhum vendedor ativo está disponível para atribuição'
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.sales
  SET salesperson_id = v_chosen
  WHERE id = _sale_id
    AND salesperson_id IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'A venda já foi atribuída por outra operação'
      USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.lead_assignments (
    sale_id,
    salesperson_id,
    rule_id,
    strategy_used
  ) VALUES (
    _sale_id,
    v_chosen,
    v_rule.id,
    v_rule.strategy
  );

  RETURN QUERY SELECT v_chosen, v_rule.strategy, v_rule.id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.route_unassigned_client_portfolio(p_client_id uuid, p_strategy text, p_salesperson_id uuid DEFAULT NULL::uuid, p_reason text DEFAULT NULL::text)
 RETURNS TABLE(portfolio_id uuid, assigned_to uuid, strategy_used text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_existing public.client_portfolio%ROWTYPE;
  v_target uuid;
  v_portfolio_id uuid;
  v_actor_salesperson_id uuid;
  v_strategy text := lower(trim(p_strategy));
  v_reason text;
BEGIN
  IF auth.role() <> 'service_role'
    AND (auth.uid() IS NULL OR NOT public.is_admin_or_manager(auth.uid())) THEN
    RAISE EXCEPTION 'Apenas administradores e gestores podem rotear clientes'
      USING ERRCODE = '42501';
  END IF;

  IF p_client_id IS NULL THEN
    RAISE EXCEPTION 'client_id é obrigatório' USING ERRCODE = '22023';
  END IF;

  IF v_strategy NOT IN ('manual', 'round_robin', 'least_loaded', 'top_performer') THEN
    RAISE EXCEPTION 'Estratégia de roteamento inválida: %', p_strategy
      USING ERRCODE = '22023';
  END IF;

  IF v_strategy = 'manual' AND p_salesperson_id IS NULL THEN
    RAISE EXCEPTION 'salesperson_id é obrigatório para atribuição manual'
      USING ERRCODE = '22023';
  END IF;

  -- Serializa tentativas concorrentes para o mesmo cliente, inclusive quando
  -- ainda não existe uma linha de carteira para bloquear com FOR UPDATE.
  PERFORM pg_advisory_xact_lock(hashtextextended(
    'route_unassigned_client_portfolio:' || p_client_id::text,
    0
  ));

  PERFORM 1 FROM public.clients WHERE id = p_client_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cliente não encontrado' USING ERRCODE = 'P0002';
  END IF;

  SELECT *
  INTO v_existing
  FROM public.client_portfolio
  WHERE client_id = p_client_id
  ORDER BY assigned_at DESC, created_at DESC, id DESC
  LIMIT 1;

  -- Repetições do mesmo pedido são idempotentes. Uma tentativa manual para
  -- outro vendedor falha de forma explícita em vez de criar dupla carteira.
  IF FOUND THEN
    IF v_strategy = 'manual'
      AND p_salesperson_id IS DISTINCT FROM v_existing.salesperson_id THEN
      RAISE EXCEPTION 'Cliente já possui uma carteira; use o fluxo explícito de transferência'
        USING ERRCODE = 'P0001';
    END IF;

    RETURN QUERY
      SELECT v_existing.id,
             v_existing.salesperson_id,
             COALESCE(v_existing.source, 'already_assigned');
    RETURN;
  END IF;

  -- As estratégias que dependem da carga global precisam ser serializadas
  -- entre clientes distintos; sem isto duas requisições podem escolher o mesmo
  -- vendedor a partir da mesma fotografia de carga.
  PERFORM pg_advisory_xact_lock(hashtextextended(
    'route_unassigned_client_portfolio:strategy:' || v_strategy,
    0
  ));

  IF v_strategy = 'manual' THEN
    v_target := p_salesperson_id;
  ELSIF v_strategy = 'round_robin' THEN
    SELECT s.id
    INTO v_target
    FROM public.salespeople AS s
    LEFT JOIN public.client_portfolio AS cp ON cp.salesperson_id = s.id
    WHERE s.is_active IS TRUE AND NOT s.eh_teste
      AND s.role IN ('closer', 'hybrid')
    GROUP BY s.id
    ORDER BY MAX(cp.assigned_at) NULLS FIRST, s.id
    LIMIT 1;
  ELSIF v_strategy = 'least_loaded' THEN
    SELECT s.id
    INTO v_target
    FROM public.salespeople AS s
    LEFT JOIN public.client_portfolio AS cp ON cp.salesperson_id = s.id
    WHERE s.is_active IS TRUE AND NOT s.eh_teste
      AND s.role IN ('closer', 'hybrid')
    GROUP BY s.id
    ORDER BY COUNT(cp.id) FILTER (WHERE cp.status = 'active') ASC, s.id
    LIMIT 1;
  ELSIF v_strategy = 'top_performer' THEN
    SELECT s.id
    INTO v_target
    FROM public.salespeople AS s
    LEFT JOIN private.sales_reais AS sa
      ON sa.salesperson_id = s.id
      AND sa.status IN ('completed', 'won', 'closed')
      AND sa.created_at >= date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'
    WHERE s.is_active IS TRUE AND NOT s.eh_teste
      AND s.role IN ('closer', 'hybrid')
    GROUP BY s.id
    ORDER BY COALESCE(SUM(sa.amount), 0) DESC, s.id
    LIMIT 1;
  END IF;

  IF v_target IS NULL THEN
    RAISE EXCEPTION 'Nenhum closer ou híbrido ativo está disponível para roteamento'
      USING ERRCODE = 'P0001';
  END IF;

  PERFORM 1
  FROM public.salespeople
  WHERE id = v_target
    AND is_active IS TRUE AND NOT eh_teste
    AND role IN ('closer', 'hybrid');
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vendedor de destino inválido ou inativo'
      USING ERRCODE = '22023';
  END IF;

  v_actor_salesperson_id := public.get_current_salesperson_id();
  v_reason := COALESCE(
    NULLIF(left(trim(COALESCE(p_reason, '')), 500), ''),
    'Atribuição de carteira: ' || v_strategy
  );

  INSERT INTO public.client_portfolio (
    client_id,
    salesperson_id,
    assigned_by,
    source,
    status
  ) VALUES (
    p_client_id,
    v_target,
    v_actor_salesperson_id,
    v_strategy,
    'active'
  )
  RETURNING id INTO v_portfolio_id;

  INSERT INTO public.lead_routing_log (
    client_id,
    to_salesperson_id,
    routing_reason
  ) VALUES (
    p_client_id,
    v_target,
    v_reason
  );

  RETURN QUERY SELECT v_portfolio_id, v_target, v_strategy;
END;
$function$;

-- ------------------------------------------------------------------ 6. encerrar a corrida
CREATE OR REPLACE FUNCTION public.finalize_race_season(_season_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _winner_id uuid;
  _top_rows jsonb;
  _season_name text;
BEGIN
  -- Apenas admins podem finalizar
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Apenas administradores podem finalizar temporadas';
  END IF;

  SELECT name INTO _season_name FROM public.race_seasons WHERE id = _season_id;
  IF _season_name IS NULL THEN
    RAISE EXCEPTION 'Temporada não encontrada';
  END IF;

  -- Top 1 e top 5 do leaderboard
  SELECT salesperson_id INTO _winner_id
  FROM public.race_leaderboard_view
  WHERE season_id = _season_id
    AND GREATEST(COALESCE(score, 0), COALESCE(total_sales, 0)) > 0
  ORDER BY progress DESC NULLS LAST, score DESC NULLS LAST, total_sales DESC NULLS LAST
  LIMIT 1;

  SELECT jsonb_agg(row_to_json(t)) INTO _top_rows
  FROM (
    SELECT salesperson_id, salesperson_name, progress, score, total_sales, deals_count
    FROM public.race_leaderboard_view
    WHERE season_id = _season_id
    ORDER BY progress DESC NULLS LAST, score DESC NULLS LAST
    LIMIT 5
  ) t;

  -- O evento entra antes de a temporada fechar: a trava de race_events so aceita temporada ativa.
  -- Insere evento de campeão do mês
  IF _winner_id IS NOT NULL THEN
    INSERT INTO public.race_events (season_id, salesperson_id, event_type, metadata)
    VALUES (
      _season_id,
      _winner_id,
      'monthly_champion',
      jsonb_build_object(
        'season_name', _season_name,
        'finalized_at', now(),
        'top5', COALESCE(_top_rows, '[]'::jsonb)
      )
    );
  END IF;

  -- Atualiza temporada
  UPDATE public.race_seasons
  SET status = 'finished',
      winner_id = _winner_id,
      updated_at = now()
  WHERE id = _season_id;

  RETURN jsonb_build_object(
    'season_id', _season_id,
    'winner_id', _winner_id,
    'top5', COALESCE(_top_rows, '[]'::jsonb)
  );
END;
$function$;

=======
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
DROP VIEW IF EXISTS public.competitive_ranking;
DROP MATERIALIZED VIEW IF EXISTS public.mv_competitive_ranking;
CREATE MATERIALIZED VIEW public.mv_competitive_ranking AS
WITH monthly_sales AS (
         SELECT sales.salesperson_id,
            sum(sales.amount) AS total_sales,
            count(*) AS deals_count
           FROM private.sales_reais sales
          WHERE ((sales.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])) AND (COALESCE(sales.closed_at, sales.updated_at) >= (date_trunc('month'::text, (now() AT TIME ZONE 'America/Sao_Paulo'::text)) AT TIME ZONE 'America/Sao_Paulo'::text)) AND (COALESCE(sales.closed_at, sales.updated_at) < ((date_trunc('month'::text, (now() AT TIME ZONE 'America/Sao_Paulo'::text)) AT TIME ZONE 'America/Sao_Paulo'::text) + '1 mon'::interval)))
          GROUP BY sales.salesperson_id
        ), monthly_leads AS (
         SELECT sales.salesperson_id,
            count(*) AS leads_count
           FROM private.sales_reais sales
          WHERE (sales.status <> ALL (ARRAY['completed'::text, 'won'::text, 'closed'::text, 'lost'::text, 'cancelled'::text]))
          GROUP BY sales.salesperson_id
        )
 SELECT s.id,
    s.name,
    s.avatar_url,
    s.role,
    COALESCE(ms.total_sales, (0)::numeric) AS total_sales,
    COALESCE(ms.deals_count, (0)::bigint) AS deals_count,
    COALESCE(ml.leads_count, (0)::bigint) AS leads_count,
    rank() OVER (ORDER BY COALESCE(ms.total_sales, (0)::numeric) DESC, COALESCE(ms.deals_count, (0)::bigint) DESC) AS rank
   FROM ((salespeople s
     LEFT JOIN monthly_sales ms ON ((s.id = ms.salesperson_id)))
     LEFT JOIN monthly_leads ml ON ((s.id = ml.salesperson_id)))
  WHERE ((s.is_active = true) AND (NOT s.eh_teste));
CREATE UNIQUE INDEX mv_competitive_ranking_id_idx ON public.mv_competitive_ranking USING btree (id);
REVOKE ALL ON public.mv_competitive_ranking FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.mv_competitive_ranking TO authenticated;
GRANT ALL ON public.mv_competitive_ranking TO service_role;

CREATE OR REPLACE FUNCTION public.ranking_com_demonstracao()
RETURNS TABLE(id uuid, name text, avatar_url text, role public.salesperson_role, total_sales numeric, deals_count bigint, leads_count bigint, rank bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT r.* FROM (
WITH monthly_sales AS (
         SELECT sales.salesperson_id,
            sum(sales.amount) AS total_sales,
            count(*) AS deals_count
           FROM sales
          WHERE ((sales.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])) AND (COALESCE(sales.closed_at, sales.updated_at) >= (date_trunc('month'::text, (now() AT TIME ZONE 'America/Sao_Paulo'::text)) AT TIME ZONE 'America/Sao_Paulo'::text)) AND (COALESCE(sales.closed_at, sales.updated_at) < ((date_trunc('month'::text, (now() AT TIME ZONE 'America/Sao_Paulo'::text)) AT TIME ZONE 'America/Sao_Paulo'::text) + '1 mon'::interval)))
          GROUP BY sales.salesperson_id
        ), monthly_leads AS (
         SELECT sales.salesperson_id,
            count(*) AS leads_count
           FROM sales
          WHERE (sales.status <> ALL (ARRAY['completed'::text, 'won'::text, 'closed'::text, 'lost'::text, 'cancelled'::text]))
          GROUP BY sales.salesperson_id
        )
 SELECT s.id,
    s.name,
    s.avatar_url,
    s.role,
    COALESCE(ms.total_sales, (0)::numeric) AS total_sales,
    COALESCE(ms.deals_count, (0)::bigint) AS deals_count,
    COALESCE(ml.leads_count, (0)::bigint) AS leads_count,
    rank() OVER (ORDER BY COALESCE(ms.total_sales, (0)::numeric) DESC, COALESCE(ms.deals_count, (0)::bigint) DESC) AS rank
   FROM ((salespeople s
     LEFT JOIN monthly_sales ms ON ((s.id = ms.salesperson_id)))
     LEFT JOIN monthly_leads ml ON ((s.id = ml.salesperson_id)))
  WHERE (s.is_active = true)
  ) r
   WHERE public.ve_demonstracao()
$$;
<<<<<<< HEAD
COMMENT ON FUNCTION public.ranking_com_demonstracao() IS 'O mesmo ranking do mes com os dados de demonstracao. Vazio sem a chave ligada.';
=======
COMMENT ON FUNCTION public.ranking_com_demonstracao() IS 'O mesmo ranking do mes com os dados de demonstracao. Vazio para quem nao esta com a chave ligada.';
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)

CREATE VIEW public.competitive_ranking WITH (security_invoker = true) AS
SELECT id, name, avatar_url, role, total_sales, deals_count, leads_count, rank
  FROM public.mv_competitive_ranking
 WHERE NOT (SELECT public.ve_demonstracao())
UNION ALL
SELECT id, name, avatar_url, role, total_sales, deals_count, leads_count, rank
  FROM public.ranking_com_demonstracao();
REVOKE ALL ON public.competitive_ranking FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.competitive_ranking TO authenticated;
GRANT ALL ON public.competitive_ranking TO service_role;

<<<<<<< HEAD
-- ------------------------------------------------------------------ 7. resumo mensal e territorios
=======
-- ------------------------------------------------------------------ 5. resumo mensal
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
ALTER TABLE public.monthly_sales_summary
  ADD COLUMN IF NOT EXISTS demo_revenue numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS demo_deals integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS demo_won_deals integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS demo_lost_deals integer NOT NULL DEFAULT 0;
COMMENT ON COLUMN public.monthly_sales_summary.demo_revenue IS 'Receita de venda de demonstracao no mes. Nao esta em revenue.';
COMMENT ON COLUMN public.monthly_sales_summary.demo_deals IS 'Vendas de demonstracao no mes. Nao estao em deals.';
COMMENT ON COLUMN public.monthly_sales_summary.demo_won_deals IS 'Vendas de demonstracao ganhas no mes. Nao estao em won_deals.';
COMMENT ON COLUMN public.monthly_sales_summary.demo_lost_deals IS 'Vendas de demonstracao perdidas no mes. Nao estao em lost_deals.';

CREATE OR REPLACE FUNCTION private.refresh_monthly_sales_summary(p_month text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Bug pré-existente: o INSERT...SELECT abaixo retorna zero linhas quando
    -- o mês ficou sem vendas (DELETE da última venda ou UPDATE cross-month),
    -- então o resumo velho nunca era limpo — linha fantasma permanente.
    IF NOT EXISTS (
        SELECT 1 FROM public.sales
        WHERE to_char(created_at, 'YYYY-MM') = p_month
    ) THEN
        DELETE FROM public.monthly_sales_summary WHERE month = p_month;
        RETURN;
    END IF;

    INSERT INTO public.monthly_sales_summary (month, revenue, deals, won_deals, lost_deals, demo_revenue, demo_deals, demo_won_deals, demo_lost_deals, updated_at)
    SELECT
        to_char(created_at, 'YYYY-MM') as month,
        COALESCE(SUM(amount) FILTER (WHERE NOT eh_teste AND (deal_status::text IN ('won', 'completed', 'closed') OR status IN ('won', 'completed', 'closed'))), 0)::NUMERIC as revenue,
        COUNT(*) FILTER (WHERE NOT eh_teste)::INT as deals,
        COUNT(*) FILTER (WHERE NOT eh_teste AND (deal_status::text IN ('won', 'completed', 'closed') OR status IN ('won', 'completed', 'closed')))::INT as won_deals,
        COUNT(*) FILTER (WHERE NOT eh_teste AND (deal_status::text IN ('lost', 'cancelled') OR status IN ('lost', 'cancelled')))::INT as lost_deals,
        COALESCE(SUM(amount) FILTER (WHERE eh_teste AND (deal_status::text IN ('won', 'completed', 'closed') OR status IN ('won', 'completed', 'closed'))), 0)::NUMERIC as demo_revenue,
        COUNT(*) FILTER (WHERE eh_teste)::INT as demo_deals,
        COUNT(*) FILTER (WHERE eh_teste AND (deal_status::text IN ('won', 'completed', 'closed') OR status IN ('won', 'completed', 'closed')))::INT as demo_won_deals,
        COUNT(*) FILTER (WHERE eh_teste AND (deal_status::text IN ('lost', 'cancelled') OR status IN ('lost', 'cancelled')))::INT as demo_lost_deals,
        now()
    FROM public.sales
    WHERE to_char(created_at, 'YYYY-MM') = p_month
    GROUP BY 1
    ON CONFLICT (month) DO UPDATE
    SET revenue = EXCLUDED.revenue,
        deals = EXCLUDED.deals,
        won_deals = EXCLUDED.won_deals,
        lost_deals = EXCLUDED.lost_deals,
        demo_revenue = EXCLUDED.demo_revenue,
        demo_deals = EXCLUDED.demo_deals,
        demo_won_deals = EXCLUDED.demo_won_deals,
        demo_lost_deals = EXCLUDED.demo_lost_deals,
        updated_at = EXCLUDED.updated_at;
END;
$function$;

<<<<<<< HEAD
DO $$ BEGIN
  PERFORM private.refresh_monthly_sales_summary(m.month) FROM (SELECT month FROM public.monthly_sales_summary) m;
END $$;

CREATE TABLE IF NOT EXISTS private.territorios_antes_20270348 AS
  SELECT id, current_owner_id, total_revenue, total_deals, conquered_at, now() AS guardado_em FROM public.territories;
COMMENT ON TABLE private.territorios_antes_20270348 IS 'Dono e totais de cada territorio antes de a migration 20270348000000 recalcular so com venda real. Serve para voltar.';
ALTER TABLE private.territorios_antes_20270348 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.territorios_antes_20270348 FROM PUBLIC, anon, authenticated;
DO $$ BEGIN
  PERFORM private.sincronizar_territorio(t.id) FROM (SELECT id FROM public.territories) t;
END $$;

REVOKE ALL ON FUNCTION public.ve_demonstracao() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cadencia_e_de_teste(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.vendedor_e_de_teste(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.ranking_com_demonstracao() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ve_demonstracao() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cadencia_e_de_teste(uuid, uuid) TO authenticated, service_role;
=======
SELECT private.refresh_monthly_sales_summary(m.month) FROM (SELECT month FROM public.monthly_sales_summary) m;

REVOKE ALL ON FUNCTION public.ve_demonstracao() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.demonstracao_definir(boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.vendedor_e_de_teste(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.ranking_com_demonstracao() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ve_demonstracao() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.demonstracao_definir(boolean) TO authenticated, service_role;
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
GRANT EXECUTE ON FUNCTION public.vendedor_e_de_teste(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ranking_com_demonstracao() TO authenticated, service_role;

COMMIT;
