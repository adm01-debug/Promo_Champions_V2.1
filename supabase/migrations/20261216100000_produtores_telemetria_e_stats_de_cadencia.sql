-- ============================================================================
-- Produtores das tabelas que a UI já lia mas ninguém escrevia:
--   * public.salesperson_performance_telemetry  (série diária por vendedor)
--   * public.cadence_advanced_stats             (cliques e agendamentos por cadência)
--
-- CAUSA: as duas tabelas só têm policy de SELECT e nenhuma função ou job as
-- alimenta (docs/DEAD_TABLES.md, seção E). As telas mostravam sempre vazio.
--
-- REGRA DE NEGÓCIO
--   Telemetria (1 linha por vendedor ativo × métrica, por dia, idempotente):
--     ligacoes_dia, emails_dia, reunioes_dia, whatsapp_dia = atividades do tipo
--     correspondente criadas nas últimas 24h e não apagadas (deleted_at nulo).
--   Cadência (1 linha por cadência e por dia):
--     click_rate      = 100 × cliques / e-mails enviados (email_engagement_scores)
--                       dos negócios inscritos na cadência; NULL sem envio.
--     bookings_count  = negócios inscritos que tiveram atividade `meeting`
--                       depois do início da inscrição.
--
-- As funções gravam em tabela sem policy de escrita, por isso são SECURITY
-- DEFINER (desvio da regra "INVOKER" justificado) com guarda explícita: só
-- admin/gestor logado ou o próprio banco (cron, auth.uid() nulo). EXECUTE
-- revogado de PUBLIC/anon.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.capture_salesperson_telemetry()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_linhas integer;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'Sem permissão para capturar telemetria' USING ERRCODE = '42501';
  END IF;

  WITH metricas(tipo, metrica) AS (
    VALUES ('call'::public.activity_type, 'ligacoes_dia'),
           ('email'::public.activity_type, 'emails_dia'),
           ('meeting'::public.activity_type, 'reunioes_dia'),
           ('whatsapp'::public.activity_type, 'whatsapp_dia')
  ),
  base AS (
    SELECT sp.id AS salesperson_id, m.tipo, m.metrica
    FROM public.salespeople sp
    CROSS JOIN metricas m
  ),
  contagem AS (
    SELECT b.salesperson_id, b.metrica,
           count(a.id)::integer AS total
    FROM base b
    LEFT JOIN public.activities a
      ON a.salesperson_id = b.salesperson_id
     AND a.activity_type = b.tipo
     AND a.deleted_at IS NULL
     AND a.created_at >= now() - interval '24 hours'
    GROUP BY b.salesperson_id, b.metrica
  ),
  novos AS (
    SELECT c.salesperson_id, c.metrica, c.total
    FROM contagem c
    WHERE NOT EXISTS (
      SELECT 1 FROM public.salesperson_performance_telemetry t
      WHERE t.salesperson_id = c.salesperson_id
        AND t.metric_type = c.metrica
        AND t.captured_at::date = current_date
    )
  ),
  ins AS (
    INSERT INTO public.salesperson_performance_telemetry
      (salesperson_id, metric_type, metric_value, captured_at)
    SELECT salesperson_id, metrica, total, now() FROM novos
    RETURNING 1
  )
  SELECT count(*) INTO v_linhas FROM ins;

  RETURN v_linhas;
END;
$$;

CREATE OR REPLACE FUNCTION public.refresh_cadence_advanced_stats()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_linhas integer;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'Sem permissão para atualizar estatísticas de cadência' USING ERRCODE = '42501';
  END IF;

  WITH inscritos AS (
    SELECT pc.cadence_id, pc.sale_id, pc.started_at
    FROM public.prospect_cadences pc
    WHERE pc.sale_id IS NOT NULL
  ),
  envio AS (
    SELECT i.cadence_id,
           sum(e.total_sent) AS enviados,
           sum(e.total_clicks) AS cliques
    FROM inscritos i
    JOIN public.email_engagement_scores e ON e.sale_id = i.sale_id
    GROUP BY i.cadence_id
  ),
  agenda AS (
    SELECT i.cadence_id, count(DISTINCT i.sale_id)::integer AS agendados
    FROM inscritos i
    JOIN public.activities a
      ON a.sale_id = i.sale_id
     AND a.activity_type = 'meeting'
     AND a.deleted_at IS NULL
     AND a.created_at >= i.started_at
    GROUP BY i.cadence_id
  ),
  -- CTE com DML roda sempre, mesmo sem ser referenciada: limpa o snapshot do dia antes de regravar.
  apagados AS (
    DELETE FROM public.cadence_advanced_stats s
    WHERE s.recorded_at::date = current_date
    RETURNING 1
  ),
  ins AS (
    INSERT INTO public.cadence_advanced_stats (cadence_id, click_rate, bookings_count, recorded_at)
    SELECT c.id,
           CASE WHEN coalesce(e.enviados, 0) > 0
                THEN round(100.0 * e.cliques / e.enviados, 2) END,
           coalesce(a.agendados, 0),
           now()
    FROM public.cadences c
    LEFT JOIN envio e ON e.cadence_id = c.id
    LEFT JOIN agenda a ON a.cadence_id = c.id
    RETURNING 1
  )
  SELECT count(*) INTO v_linhas FROM ins;

  RETURN v_linhas;
END;
$$;

REVOKE ALL ON FUNCTION public.capture_salesperson_telemetry() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.refresh_cadence_advanced_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.capture_salesperson_telemetry() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.refresh_cadence_advanced_stats() TO authenticated, service_role;

COMMENT ON FUNCTION public.capture_salesperson_telemetry() IS
  'Captura a telemetria diária (ligações, e-mails, reuniões, WhatsApp das últimas 24h) por vendedor. Idempotente no dia.';
COMMENT ON FUNCTION public.refresh_cadence_advanced_stats() IS
  'Recalcula click_rate e bookings_count por cadência e regrava o snapshot do dia.';

-- Agenda diária (idempotente: recria o job se já existir).
DO $$
BEGIN
  PERFORM cron.unschedule('capture-salesperson-telemetry-daily')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'capture-salesperson-telemetry-daily');
  PERFORM cron.schedule('capture-salesperson-telemetry-daily', '50 2 * * *',
    'SELECT public.capture_salesperson_telemetry();');

  PERFORM cron.unschedule('refresh-cadence-advanced-stats-daily')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'refresh-cadence-advanced-stats-daily');
  PERFORM cron.schedule('refresh-cadence-advanced-stats-daily', '55 2 * * *',
    'SELECT public.refresh_cadence_advanced_stats();');
END;
$$;
