-- F0479: a politica de retencao de salesperson_performance_telemetry apontava para
-- created_at, coluna que a tabela nao possui. public.fn_apply_data_retention marca a
-- policy como 'skipped:missing' e nada dessa tabela era purgado (retencao de 90 dias
-- descumprida e crescimento sem limite).
UPDATE public.data_retention_policies
   SET ts_column = 'captured_at',
       updated_at = now()
 WHERE table_name = 'salesperson_performance_telemetry'
   AND ts_column IS DISTINCT FROM 'captured_at';

-- A purga filtra por captured_at e o painel de performance consulta por vendedor.
CREATE INDEX IF NOT EXISTS idx_sp_perf_telemetry_captured_at
  ON public.salesperson_performance_telemetry (captured_at);

CREATE INDEX IF NOT EXISTS idx_sp_perf_telemetry_salesperson_captured
  ON public.salesperson_performance_telemetry (salesperson_id, captured_at DESC);

-- Cron de falha acumula desde outubro e e purgado por created_at sem indice.
CREATE INDEX IF NOT EXISTS idx_cron_failure_alerts_created_at
  ON public.cron_failure_alerts (created_at);