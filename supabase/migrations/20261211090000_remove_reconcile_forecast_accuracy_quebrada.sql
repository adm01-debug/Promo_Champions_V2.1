-- ============================================================================
-- Remove public.reconcile_forecast_accuracy(integer): função quebrada e morta.
--
-- MOTIVO
-- A função referencia nove colunas que não existem no schema:
--
--   public.forecast_snapshots  →  snapshot_date, horizon_days,
--                                 realistic_value, actual_realized_value
--     (colunas reais: id, period_start, period_end, owner_id, segment,
--      forecast_amount, forecast_deals, weighted_amount, commit_amount,
--      best_case_amount, source, snapshot_at, created_at)
--
--   public.forecast_accuracy   →  period_start, period_end, forecasted_value,
--                                 actual_value, deviation_pct
--     (colunas reais: id, snapshot_id, actual_amount, actual_deals,
--      variance_amount, variance_pct, mape, bias, computed_at)
--
-- Qualquer chamada levanta 42703 (undefined_column) na primeira instrução, ou
-- seja a função nunca gravou uma linha. Ela tem GRANT EXECUTE para
-- `authenticated`, então ficava exposta no schema público só para falhar.
--
-- NÃO HÁ CHAMADOR: nenhum cron.job, nenhuma edge function, nenhum arquivo em
-- src/ e nenhuma outra função do banco a chamam.
--
-- QUEM FAZ O TRABALHO DE VERDADE: a edge function `compute-forecast-accuracy`,
-- que grava forecast_accuracy com as colunas certas, já roda todo dia às 6h45
-- (cron `compute-forecast-accuracy-daily`, migration
-- 20261208300000_agenda_crons_orfaos.sql) e tem botão na tela de Revenue
-- Intelligence (src/hooks/revenue-intelligence/useForecastAccuracy.ts).
-- Por isso a correção é remover, não reescrever: reescrever criaria um segundo
-- caminho de gravação concorrendo com a edge function na mesma tabela.
--
-- Reversível: basta recriar a função a partir do histórico, mas não há motivo.
-- ============================================================================

DROP FUNCTION IF EXISTS public.reconcile_forecast_accuracy(integer);

-- Guarda: se a função sobreviver ao DROP (assinatura diferente da esperada),
-- a migration falha em vez de passar em silêncio.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'reconcile_forecast_accuracy'
  ) THEN
    RAISE EXCEPTION 'reconcile_forecast_accuracy ainda existe em public apos o DROP';
  END IF;
END $$;
