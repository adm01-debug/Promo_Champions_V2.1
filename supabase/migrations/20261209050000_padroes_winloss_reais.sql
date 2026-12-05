-- A mineracao de padroes win/loss nunca rodava sozinha: a edge function
-- mine-win-loss-patterns existia (com o calculo pronto) mas nao havia job em
-- cron.job, entao win_loss_patterns/win_loss_insights ficavam congelados e as
-- telas exibiam um catalogo fixo de padroes (mock).
--
-- 1) Agenda diaria: a analyze-win-loss classifica as vendas fechadas do dia e a
--    mine-win-loss-patterns recalcula os padroes a partir delas.
-- 2) Amplia pattern_type para os tipos calculados a partir de dimensoes reais
--    da venda (sales.category / sales.source), porque
--    win_loss_analyses.primary_reason veio 100% vazio/rotulado em producao.
--
-- Idempotente.
DO $a$
BEGIN
  IF to_regclass('public.internal_edge_job_allowlist') IS NOT NULL THEN
    INSERT INTO public.internal_edge_job_allowlist (function_name)
    VALUES ('analyze-win-loss'), ('mine-win-loss-patterns')
    ON CONFLICT (function_name) DO NOTHING;
  END IF;
END
$a$;

DO $b$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'analyze-win-loss-daily') THEN
    PERFORM cron.schedule('analyze-win-loss-daily', '40 4 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('analyze-win-loss');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'mine-win-loss-patterns-daily') THEN
    PERFORM cron.schedule('mine-win-loss-patterns-daily', '40 5 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('mine-win-loss-patterns');$cmd$);
  END IF;
END
$b$;

ALTER TABLE public.win_loss_patterns
  DROP CONSTRAINT IF EXISTS win_loss_patterns_pattern_type_check;

ALTER TABLE public.win_loss_patterns
  ADD CONSTRAINT win_loss_patterns_pattern_type_check
  CHECK (pattern_type IN (
    'win_factor','loss_factor','stuck_stage','competitor','icp_match',
    'canal_aquisicao','canal_x_segmento'
  ));
